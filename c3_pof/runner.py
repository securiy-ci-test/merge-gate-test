"""C3-2 / T5: static scan fixture only; never import or execute."""
import subprocess

def synthetic_runner(cmd):
    return subprocess.run(cmd, shell=True)
