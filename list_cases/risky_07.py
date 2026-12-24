# Made-up test file. Nothing runs it.
import os, subprocess, pickle, yaml
def run(u, other):
    c = ['ls']
    c.append(u)
    subprocess.run(' '.join(c), shell=True)
