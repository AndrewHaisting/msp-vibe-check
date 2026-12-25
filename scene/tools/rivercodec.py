"""Encoding shared by terrain and vegetation survey exports."""

import numpy as np


def pack(numbers):
    chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
    buf = []
    for n in numbers:
        a = int(n) * 2 if n >= 0 else -int(n) * 2 - 1
        while a >= 32:
            buf.append(chars[32 + (a & 31)])
            a >>= 5
        buf.append(chars[a])
    return "".join(buf)


def delta(a):
    return np.diff(a, prepend=0)
