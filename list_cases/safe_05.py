# Made-up test file. Nothing runs it.
import os, subprocess, pickle, yaml
def run(u, other):
    c = ['ls']
    c.append('-l')
    print(len(c), str(c))
    os.system(' '.join(c))
