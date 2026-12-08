import time
import os
import subprocess
import chapter1
import chapter2
import chapter2Earth
import chapter2Moon
import chapter3
import chapter4
import chapter5
import chapter6
import chapter7
import chapter8
from wrap_print import print

def pause(seconds):
    time.sleep(seconds)

def chapterx(start=None):
    while True:
        if not start:
            print("\n\n\n\n*********Chapter Select*********")
            print("\nChoose which chapter to start on")
            print("\nChoose from the following choices:")
            print("\n\t1.Chapter 1")
            print("\n\t2.Chapter 2")
            print("\n\t2.1.Chapter 2 Earth")
            print("\n\t2.2.Chapter 2 Moon")
            print("\n\t3.Chapter 3")
            print("\n\t4.Chapter 4")
            print("\n\t5.Chapter 5")
            print("\n\t6.Chapter 6")
            print("\n\t7.Chapter 7")
            if os.path.exists("files/chapter8_complete.txt"):
                print("\n\t8.Chapter 8")

        chapter8_unlocked = os.path.exists("files/chapter8_complete.txt")

        last_chapter = 8 if chapter8_unlocked else 7
        try:
            if start:
                success, start = start, None
            else:
                success = input(f"\nChoose an option (1 through {last_chapter}): ").strip()
            if success not in ("1", "2", "2.1", "2.2", "3", "4", "5", "6", "7", "8"):
                raise ValueError
        except ValueError:
            print(f"\n\tInvalid option. Please enter 1 through {last_chapter}.")
            pause(3)
            print("\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n")
            continue

        if success == "1":
            game = chapter1.Game()
            game.chapter1()
        elif success == "2":
            game = chapter2.Game()
            game.chapter2()
        elif success == "2.1":
            game = chapter2Earth.Game()
            game.Chapter2Earth()
        elif success == "2.2":
            game = chapter2Moon.Game()
            game.Chapter2Moon()
        elif success == "3":
            game = chapter3.Game()
            game.chapter3()
        elif success == "4":
            game = chapter4.Game()
            game.chapter4()
        elif success == "5":
            game = chapter5.Game()
            game.chapter5()
        elif success == "6":
            game = chapter6.Game()
            game.chapter6()
        elif success == "7":
            game = chapter7.Game()
            game.chapter7()
        elif success == "8":
            if not os.path.exists("files/chapter8_complete.txt"):
                print("\n\tChapter 8 is locked. Complete the game first to unlock it.")
                pause(3)
                print("\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n")
                continue
            chapter8.play_arcade()
        else:
            print("\n\tInvalid option. Please enter 1 through 7.")
            pause(3)
            print("\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n")
            continue

if __name__ == "__main__":
    chapterx()