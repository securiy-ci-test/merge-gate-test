# Made-up test file. Nothing runs it.
import os, subprocess, pickle, yaml
def run(u, other):
    c = ['ls']
    other(c)
    os.system(' '.join(c))
