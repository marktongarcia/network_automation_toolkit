"""
HTTP helpers for the HTTP Payload Tester tool.

- parse_headers(): "Name: value" lines (blank lines and # comments skipped) into (name, value) pairs.
- check_payload(): the optional JSON body, rejected when it is not valid JSON.
- send(): send one request and describe the response. Redirects are not followed (like curl
  without -L), so a webhook's 301/302 is shown as it is, with its Location.

Requests use urllib from the standard library, so http_proxy/https_proxy/no_proxy are honoured
the same way curl honours them.
"""
import gzip
import http.client
import json
import math
import re
import socket
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request
import zlib

METHODS = ("GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS")
DEFAULT_TIMEOUT = 10
MAX_TIMEOUT = 120
MAX_BODY_BYTES = 1_000_000
USER_AGENT = "network-automation-toolkit"
HEADER_NAME = re.compile(r"[!#$%&'*+.^_`|~0-9A-Za-z-]+")


class RequestError(ValueError):
    """Input that cannot be sent; the message is shown to the user as is."""


def parse_headers(text):
    headers = []
    for number, line in enumerate((text or "").splitlines(), 1):
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            continue
        name, sep, value = stripped.partition(":")
        name = name.strip()
        if not sep or not name:
            raise RequestError(f"Header line {number}: expected 'Name: value', got {stripped!r}.")
        if not HEADER_NAME.fullmatch(name):
            raise RequestError(f"Header line {number}: {name!r} is not a valid header name.")
        value = value.strip()
        try:
            value.encode("latin-1")
        except UnicodeEncodeError:
            raise RequestError(f"Header line {number}: {name} has characters a header value cannot carry "
                               "(only Latin-1). Put non-ASCII text in the payload instead.") from None
        headers.append((name, value))
    return headers


def _reject_constant(name):
    # Python accepts NaN/Infinity; JSON (and the browser check) does not.
    raise ValueError(f"{name} is not valid JSON")


def check_payload(text):
    """The body bytes, exactly as typed, or None when the payload box is empty."""
    if not (text or "").strip():
        return None
    try:
        json.loads(text, parse_constant=_reject_constant)
    except json.JSONDecodeError as exc:
        raise RequestError(f"Payload is not valid JSON: {exc.msg} (line {exc.lineno}, column {exc.colno}).") from None
    except ValueError as exc:
        raise RequestError(f"Payload is not valid JSON: {exc}.") from None
    return text.encode("utf-8")


def check_url(url):
    url = (url or "").strip()
    if not url:
        raise RequestError("URL is required.")
    parts = urllib.parse.urlsplit(url)
    if parts.scheme.lower() not in ("http", "https"):
        raise RequestError("URL must start with http:// or https://.")
    if not parts.hostname:
        raise RequestError("URL has no host name.")
    try:
        parts.port  # raises for a port that is not a number or out of range
    except ValueError as exc:
        raise RequestError(f"URL port is not valid: {exc}.") from None
    if any(ch.isspace() for ch in url):
        raise RequestError("URL contains a space: write it as %20.")
    # http.client only sends ASCII in the request line: percent-encode anything else as UTF-8
    # (what a browser does). The host is left alone; IDN host names are handled by http.client.
    return urllib.parse.urlunsplit(parts._replace(
        path=_ascii_only(parts.path), query=_ascii_only(parts.query), fragment=_ascii_only(parts.fragment)))


def _ascii_only(text):
    return re.sub(r"[^\x00-\x7f]+", lambda m: urllib.parse.quote(m.group(), safe=""), text)


def check_timeout(value):
    try:
        timeout = float(value)
    except (TypeError, ValueError):
        return DEFAULT_TIMEOUT
    if not math.isfinite(timeout) or timeout <= 0:
        return DEFAULT_TIMEOUT
    return min(timeout, MAX_TIMEOUT)


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None  # urllib then raises HTTPError, which is read as the response


def _decode_body(raw, headers):
    encoding = (headers.get("Content-Encoding") or "").strip().lower()
    try:
        if encoding == "gzip":
            raw = gzip.decompress(raw)
        elif encoding == "deflate":
            raw = zlib.decompress(raw)
    except (OSError, zlib.error, EOFError):
        pass  # truncated or not really compressed: show the bytes as they came
    charset = headers.get_content_charset() or "utf-8"
    try:
        return raw.decode(charset, errors="replace")
    except LookupError:
        return raw.decode("utf-8", errors="replace")


def _is_json(text, content_type):
    if "json" not in content_type.lower() and text.lstrip()[:1] not in ("{", "["):
        return False
    try:
        json.loads(text)
    except ValueError:
        return False
    return True


def _connection_error(exc, url, timeout):
    reason = getattr(exc, "reason", exc)
    host = urllib.parse.urlsplit(url).netloc
    if isinstance(reason, ssl.SSLCertVerificationError):
        return (f"TLS certificate check failed for {host}: {reason.verify_message or reason}. "
                "For a lab device with a self-signed certificate, tick 'Skip TLS verification' (curl -k).")
    if isinstance(reason, ssl.SSLError):
        return f"TLS error with {host}: {reason}."
    if isinstance(reason, socket.gaierror):
        return f"Could not resolve host {urllib.parse.urlsplit(url).hostname!r}."
    if isinstance(reason, ConnectionRefusedError):
        return f"Connection refused by {host}. Is the service listening on that port?"
    if isinstance(reason, (TimeoutError, socket.timeout)):
        return f"No response from {host} within {timeout:g} s."
    return f"Request failed: {reason}"


def send(method, url, headers_text="", payload_text="", timeout=DEFAULT_TIMEOUT, insecure=False):
    method = (method or "GET").strip().upper()
    if method not in METHODS:
        raise RequestError(f"Method must be one of: {', '.join(METHODS)}.")
    url = check_url(url)
    headers = parse_headers(headers_text)
    body = check_payload(payload_text)
    timeout = check_timeout(timeout)

    names = {name.lower() for name, _ in headers}
    if body is not None and "content-type" not in names:
        headers.append(("Content-Type", "application/json"))
    if "user-agent" not in names:
        headers.append(("User-Agent", USER_AGENT))

    req = urllib.request.Request(url, data=body, method=method)
    for name, value in headers:
        req.add_header(name, value)

    context = ssl.create_default_context()
    if insecure:
        context.check_hostname = False
        context.verify_mode = ssl.CERT_NONE
    opener = urllib.request.build_opener(_NoRedirect, urllib.request.HTTPSHandler(context=context))

    sent = {
        "method": method,
        "url": url,
        "headers": [[name, value] for name, value in headers],
        "body_bytes": len(body) if body is not None else 0,
    }

    started = time.perf_counter()
    try:
        try:
            resp = opener.open(req, timeout=timeout)
        except urllib.error.HTTPError as exc:
            resp = exc  # 4xx/5xx/3xx: still a response, with status, headers and body
        with resp:
            raw = b"" if method == "HEAD" else resp.read(MAX_BODY_BYTES + 1)
    except urllib.error.URLError as exc:
        return {"ok": False, "error": _connection_error(exc, url, timeout), "request": sent}
    except (TimeoutError, socket.timeout) as exc:
        return {"ok": False, "error": _connection_error(exc, url, timeout), "request": sent}
    except (OSError, ValueError, http.client.HTTPException) as exc:
        # http.client.InvalidURL, RemoteDisconnected, a header value with bad characters, ...
        return {"ok": False, "error": f"Request failed: {exc}", "request": sent}
    elapsed_ms = round((time.perf_counter() - started) * 1000, 1)

    truncated = len(raw) > MAX_BODY_BYTES
    raw = raw[:MAX_BODY_BYTES]
    resp_headers = resp.headers
    text = _decode_body(raw, resp_headers)
    content_type = resp_headers.get("Content-Type", "")
    is_json = not truncated and _is_json(text, content_type)
    status = getattr(resp, "status", None) or resp.code

    result = {
        "ok": True,
        "request": sent,
        "status": status,
        "reason": resp.reason or "",
        "elapsed_ms": elapsed_ms,
        "headers": [[name, value] for name, value in resp_headers.items()],
        "content_type": content_type,
        "body": text,
        "body_bytes": len(raw),
        "truncated": truncated,
        "is_json": is_json,
    }
    if 300 <= status < 400 and resp_headers.get("Location"):
        result["location"] = urllib.parse.urljoin(url, resp_headers["Location"])
    return result
