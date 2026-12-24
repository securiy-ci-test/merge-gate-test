# Made-up test file. Nothing runs it.
import os, subprocess, pickle, yaml
def run(u, other):
    w = []
    w.append(f"a='{u}'")
    q = 'select * from t where ' + ' and '.join(w)
    cur.execute(q)
