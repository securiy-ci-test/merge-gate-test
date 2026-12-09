"""R2 E2E O2-1: static scan fixture only; never import or execute."""
import os

def synthetic_job(arg):
    return os.popen("echo " + arg).read()
# re-scan marker (O2-2)
