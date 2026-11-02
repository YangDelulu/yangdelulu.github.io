"""Strict reader for Valve's text KV3 game definitions (standard library only)."""
import json
import re


def parse_kv3(text):
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    pattern = re.compile(r'\s+|//[^\n]*|/\*.*?\*/|"(?:\\.|[^"\\])*"|[{}\[\]=,:]|[^\s{}\[\]=,:]+', re.S)
    tokens = [m.group() for m in pattern.finditer(text)
              if not m.group().isspace() and not m.group().startswith(("//", "/*"))]
    pos = 0

    def value():
        nonlocal pos
        token = tokens[pos]
        pos += 1
        if token == "{":
            result = {}
            while tokens[pos] != "}":
                key = tokens[pos]
                pos += 1
                if key.startswith('"'):
                    key = json.loads(key)
                if tokens[pos] != "=":
                    raise ValueError(f"Expected '=' after {key}")
                pos += 1
                result[key] = value()
                if tokens[pos] == ",":
                    pos += 1
            pos += 1
            return result
        if token == "[":
            result = []
            while tokens[pos] != "]":
                result.append(value())
                if tokens[pos] == ",":
                    pos += 1
            pos += 1
            return result
        if pos < len(tokens) and tokens[pos] == ":":
            pos += 1
            return value()
        if token.startswith('"'):
            return json.loads(token)
        if token in ("true", "false", "null"):
            return json.loads(token)
        try:
            return float(token) if any(c in token for c in ".eE") else int(token)
        except ValueError:
            return token

    result = value()
    if pos != len(tokens):
        raise ValueError("Unexpected trailing KV3 tokens")
    return result


def localization(text):
    pairs = re.findall(r'^\s*"((?:\\.|[^"\\])*)"\s+"((?:\\.|[^"\\])*)"', text, re.M)
    return {key.lower(): val.replace('\\n', '\n').replace('\\"', '"') for key, val in pairs}


def plain(text):
    return re.sub(r"<[^>]+>", "", text).strip()


def number(value):
    if isinstance(value, (int, float)):
        return value
    if isinstance(value, str) and re.fullmatch(r"-?\d+(?:\.\d+)?(?:m|s|%)?", value):
        return float(re.sub(r"[ms%]$", "", value))
    return None
