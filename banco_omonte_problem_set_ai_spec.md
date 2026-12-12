# Banco Omonte — Problem Set Specification

## Problem A: Reestructuracion de Salas en Banco Omonte
- **Problem ID:** `omontegallery`
- **Topic:** Dynamic Programming

### Statement
The main customer service wing of **Banco Omonte** has $2N$ rooms laid out as $N$ consecutive rows of $2$ parallel rooms (left and right). Doors connect adjacent rooms north-south and east-west, but not diagonally. Due to staffing cuts, management must close off exactly $k$ rooms. Visitors and security personnel must be able to enter through at least one of the two rooms at the first row, walk through the wing, and exit through at least one of the two rooms at the $N$-th row. Therefore, no two closed rooms may block passage: closing both rooms in the same row or closing two rooms in adjacent rows that touch diagonally is forbidden. Each room has an operational utility value $v$. Determine the maximum total utility remaining in the open rooms after closing $k$ rooms validly.

### Input
Multiple test cases. Each test case begins with two integers $N$ and $k$ ($3 \le N \le 200$, $0 \le k \le N$), representing the number of rows and the number of rooms to close. Next follow $N$ lines, each containing two integers $v_L$ and $v_R$ ($0 \le v_L, v_R \le 100$), the utility values of the left and right rooms in that row. Input terminates with a line containing `0 0` (do not process).

### Output
For each test case, output a single integer on its own line: the maximum total utility of the remaining open rooms.

### Samples

#### Sample 1
**Input**
```text
6 4
3 1
2 1
1 2
1 3
3 3
0 0
0 0
```
**Output**
```text
17
```

#### Sample 2
**Input**
```text
4 3
3 4
1 1
1 1
5 6
0 0
```
**Output**
```text
17
```

#### Sample 3
**Input**
```text
10 5
7 8
4 9
3 7
5 9
7 2
10 3
0 10
3 2
6 3
7 9
0 0
```
**Output**
```text
102
```

---

## Problem B: Monitoreo de Flujo en Ventanillas Omonte
- **Problem ID:** `omontetellers`
- **Topic:** Segment Tree / Fenwick Tree (Binary Indexed Tree)

### Statement
The headquarters of **Banco Omonte** operates a continuous line of $N$ service tellers numbered $1$ through $N$ from left to right. Each teller $i$ starts the day with $a_i$ processed transactions. During the day, the central system receives $Q$ real-time events of two types:
1. Point update (`U p x`): Add $x$ transactions (possibly negative due to audit adjustments) to teller $p$.
2. Range sum query (`Q l r`): Compute the total accumulated transactions across tellers $l$ through $r$ inclusive.

### Input
The first line contains two integers $N$ and $Q$ ($1 \le N, Q \le 200\,000$). The second line contains $N$ integers $a_1, a_2, \dots, a_N$ ($0 \le a_i \le 10^6$). Each of the next $Q$ lines is either:
- `U p x` ($1 \le p \le N$, $-10^6 \le x \le 10^6$), guaranteed that a teller's transaction count never drops below $0$.
- `Q l r` ($1 \le l \le r \le N$).

### Output
For each `Q l r` query, print the sum of transactions in the range $[l, r]$ on a separate line.

### Samples

#### Sample 1
**Input**
```text
5 4
5 8 4 9 6
Q 2 4
U 3 6
Q 2 4
Q 1 5
```
**Output**
```text
21
27
38
```

#### Sample 2
**Input**
```text
4 5
10 20 30 40
Q 1 4
U 2 -5
U 4 10
Q 2 3
Q 1 4
```
**Output**
```text
100
45
105
```

#### Sample 3
**Input**
```text
3 3
1000000 1000000 1000000
U 1 1000000
Q 1 3
Q 2 2
```
**Output**
```text
4000000
1000000
```

---

## Problem C: Perimetro y Superficie de Bovedas Omonte
- **Problem ID:** `omontevault`
- **Topic:** Computational Geometry (Shoelace Formula)

### Statement
The architecture department of **Banco Omonte** is auditing the physical vaults and armored rooms of its regional branches. Each vault floorplan forms a simple polygon (no self-intersections) defined by $M$ consecutive vertices in Cartesian coordinates measured in meters. Given the ordered vertices of each vault, compute its exact interior area in square meters.

### Input
Multiple test cases. Each test case begins with an integer $M$ ($3 \le M \le 1\,000$), the number of vertices of the polygon. The following $M$ lines each contain two integers $x_i$ and $y_i$ ($-10\,000 \le x_i, y_i \le 10\,000$), giving the coordinates of the vertices in consecutive order (clockwise or counterclockwise) around the perimeter. The polygon is guaranteed to be simple with positive area. Input ends with a line containing `0`.

### Output
For each test case, print the exact area of the vault rounded to one decimal place (`0.0` format).

### Samples

#### Sample 1
**Input**
```text
6
0 0
6 0
6 2
2 2
2 5
0 5
0
```
**Output**
```text
18.0
```

#### Sample 2
**Input**
```text
3
0 0
5 0
0 3
0
```
**Output**
```text
7.5
```

#### Sample 3
**Input**
```text
5
-2 -1
4 -1
4 3
1 5
-2 3
0
```
**Output**
```text
30.0
```