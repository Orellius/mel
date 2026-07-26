book = ["sharpness", "unbreaking", "mending"]
level = [5, 3, 1]
marks = ["i", "ii", "iii", "iv", "v"]

def roman(n):
    return marks[n - 1]

for i in range(0, len(book)):
    print(book[i] + " " + roman(level[i]))
