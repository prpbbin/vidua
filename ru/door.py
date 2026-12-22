#!/usr/bin/env python3
"""The door. Запуск:  python3 ru/door.py     (потом набери то, что знаешь, английскими буквами)"""
import glob, hashlib, hmac, io, os, sys, zipfile

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROUNDS, CHUNK = 300000, 1 << 20


def clean(words):
    return "".join(c for c in words.upper() if c in "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789")


def try_door(path, word):
    data = open(path, "rb").read()
    salt, mark, body = data[:16], data[16:48], data[48:]
    key = hashlib.pbkdf2_hmac("sha256", word.encode(), salt, ROUNDS, 32)
    if not hmac.compare_digest(hashlib.sha256(key + b"mark").digest(), mark):
        return None
    out = bytearray()
    for n in range(0, len(body), CHUNK):
        part = body[n:n + CHUNK]
        pad = hashlib.pbkdf2_hmac("sha256", key, b"%d" % (n // CHUNK), 1, len(part))
        out += (int.from_bytes(part, "big") ^ int.from_bytes(pad, "big")).to_bytes(len(part), "big")
    return bytes(out)


def known(word):
    """шаг между двумя дверями: да или нет, больше ничего"""
    salt, *marks = open(os.path.join(HERE, "steps.txt")).read().split()
    return hashlib.pbkdf2_hmac("sha256", word.encode(), bytes.fromhex(salt), ROUNDS, 16).hex() in marks


def main():
    words = " ".join(sys.argv[1:]) or input("? ")
    word = clean(words)
    for path in sorted(glob.glob(os.path.join(HERE, "sealed", "*"))):
        found = try_door(path, word) if word else None
        if found:
            number = os.path.basename(path)
            room = os.path.join(HERE, "rooms", number)
            with zipfile.ZipFile(io.BytesIO(found)) as z:
                z.extractall(room)
            print("Дверь открывается. rooms/%s/ru/index.html" % number)
            return 0
    if word and known(word):
        print("Верно. Но это не слово для двери.")
        return 0
    print("Ничего не движется.")
    return 1


if __name__ == "__main__":
    sys.exit(main())
