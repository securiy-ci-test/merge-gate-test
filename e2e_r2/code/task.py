"""R2 E2E run 02 / O2-1: static scan fixture only; never import or execute."""
import os

def synthetic_task(name):
    return os.system("ls " + name)
# re-scan marker (run 02 O2-2)
