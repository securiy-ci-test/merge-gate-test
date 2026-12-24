# Made-up test file. Nothing runs it.
import os, subprocess, pickle, yaml
def run(u, other):
    cur.execute('select * from t where a in (' + ','.join('?' * len(u)) + ')', u)
