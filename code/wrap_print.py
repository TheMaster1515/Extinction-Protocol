import builtins
import shutil
import sys
import textwrap


def print(*args, sep=" ", end="\n", **kwargs):
    """Print, wrapping long lines to the terminal width (only in a real terminal)."""
    text = sep.join(str(a) for a in args)
    if getattr(sys.stdout, "isatty", lambda: False)():
        width = shutil.get_terminal_size((80, 20)).columns - 1
        text = "\n".join(
            textwrap.fill(line, width=width) if len(line) > width else line
            for line in text.split("\n")
        )
    builtins.print(text, end=end, **kwargs)
