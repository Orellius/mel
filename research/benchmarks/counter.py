def tally():
    xp = 0
    def grant(n):
        nonlocal xp
        xp = xp + n
        return xp
    return grant

bar = tally()
bar(7)
bar(10)
print("xp:", bar(13))
