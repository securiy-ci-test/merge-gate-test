# Made-up test file. Nothing runs it.
import os, subprocess, pickle, yaml
def run(u, other):
    c = []
    c.append(u)
    return yaml.load('\n'.join(c), Loader=yaml.SafeLoader)
