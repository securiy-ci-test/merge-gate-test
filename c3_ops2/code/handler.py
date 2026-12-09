"""C3-1 / OPS-2: static scan fixture only; never import or execute."""
import os

def synthetic_handler(command):
    return os.system(command)
