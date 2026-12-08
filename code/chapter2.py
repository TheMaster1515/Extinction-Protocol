import cv2
import time
import chapter2Earth
import chapter2Moon
import character_data
from wrap_print import print


def save_job(job):
    character_data.update_character("files/character.txt", Job=job)


class Game:
    def recallCharacterData(self, filename):
        try:
            with open(filename, 'r') as f:
                lines = f.readlines()
                name = lines[0].split(": ")[1].strip()
                age = int(lines[1].split(": ")[1].strip())
                colony = lines[2].split(": ")[1].strip()
            return name, age, colony
        except (FileNotFoundError, IndexError, ValueError):
            return "Unknown", 0, "Unknown"

    def recallCharacterWork(self, filename):
        try:
            with open(filename, 'r') as f:
                lines = f.readlines()
                person = lines[3].split(": ")[1].strip()
                ship = lines[4].split(": ")[1].strip()
            return person, ship
        except (FileNotFoundError, IndexError):
            return "Unknown", "Unknown"

    def recallCharacterJob(self, filename):
        return character_data.read_character(filename).get("Job", "Unknown")


    def Chapter2Earth(self):
        game = chapter2Earth.Game()
        return game.Chapter2Earth()

    def Chapter2Moon(self):
        game = chapter2Moon.Game()
        return game.Chapter2Moon()

    def chapter2(self):
        recalledName, recalledAge, recalledColony = self.recallCharacterData("files/character.txt")
        recalledPerson, recalledShip = self.recallCharacterWork("files/character.txt")
        recalledJob = self.recallCharacterJob("files/character.txt")
        print("Here is your character's information")
        print(f"Name: {recalledName}")
        print(f"Age: {recalledAge}")
        print(f"Colony: {recalledColony}")
        print("Job: !!!Classified!!!")
        input("\nPress Enter To Continue...")
        imagePath = "images/Chapter_2.jpg"
        image = cv2.imread(imagePath)
        if image is not None:
            window_name = "Chapter 2"
            cv2.namedWindow(window_name, cv2.WINDOW_NORMAL)
            cv2.imshow(window_name, image)
            # Request topmost/focus so the window is not hidden behind terminal.
            try:
                height, width = image.shape[:2]
                scale = min(1.0, 900 / width, 600 / height)
                cv2.resizeWindow(window_name, int(width * scale), int(height * scale))
                cv2.setWindowProperty(window_name, cv2.WND_PROP_TOPMOST, 1)
            except Exception:
                pass
            cv2.waitKey(50)
            start_time = time.time()
            while True:
                if cv2.getWindowProperty(window_name, cv2.WND_PROP_VISIBLE) < 1:
                    break
                current_time = time.time()
                elapsed_seconds = current_time - start_time
                if elapsed_seconds > 5.0:
                    break
                key = cv2.waitKey(1)
                if key != -1 or key == 27:
                    break
            try:
                cv2.destroyAllWindows()
                for _ in range(5):
                    cv2.waitKey(1)
            except cv2.error:
                pass
        else:
            print("Error: Could not open or find the image.")
        print("\n\n\n\n\n\n\n\n\n\n\n\n\n________________________________")
        print("      /   |     |   \\ ")
        print("      |_____________| ")
        print("        |  |   |  |")
        print("        ****   ****")
        print("        ****   ****")
        print("       ****** ******")
        print("     *****************")
        print("\nLANDING IN 5... ")
        print("________________________________")
        time.sleep(1)
        print("\n\n\n\n\n\n\n\n\n\n\n\n\n________________________________")
        print("       .' |     | '.")
        print("      /   |     |   \\ ")
        print("      |_____________| ")
        print("        |  |   |  |")
        print("        ****   ****")
        print("        ****   ****")
        print("       ****** ******")
        print("\nLANDING IN 4...")
        print("________________________________")
        time.sleep(1)
        print("\n\n\n\n\n\n\n\n\n\n\n\n\n________________________________")
        print("         _|_____|_")
        print("       .' |     | '.")
        print("      /   |     |   \\ ")
        print("      |_____________| ")
        print("        |  |   |  |")
        print("        ****   ****")
        print("        ****   ****")
        print("\nLANDING IN 3...")
        print("________________________________")
        time.sleep(1)
        print("\n\n\n\n\n\n\n\n\n\n\n\n\n________________________________")
        print("          | / \\ |")
        print("         _|_____|_")
        print("       .' |     | '.")
        print("      /   |     |   \\ ")
        print("      |_____________| ")
        print("        |  |   |  |")
        print("        ****   ****")
        print("\nLANDING IN 2....")
        print("________________________________")
        time.sleep(1)
        print("\n\n\n\n\n\n\n\n\n\n\n\n\n________________________________")
        print("           / _ \\")
        print("          | / \\ |")
        print("         _|_____|_")
        print("       .' |     | '.")
        print("      /   |     |   \\ ")
        print("      |_____________| ")
        print("        |  |   |  |")
        print("\nLANDING IN 1...")
        print("________________________________")
        time.sleep(1)
        print("\n\n\n\n\n\n\n\n\n\n\n\n\n________________________________")
        print("            / \\")
        print("           / _ \\")
        print("          | / \\ |")
        print("         _|_____|_")
        print("       .' |     | '.")
        print("      /   |     |   \\ ")
        print("      |_____________| ")
        print("________________________________")
        input("\nPress Enter to continue...")
        while True:
            print("\n\n\n\n***********Chapter 2***********")
            print(f"\nYou are at MEPS and you and your friend get separated. They are doing all sorts of checks on you.")
            print("\nNow you are just about done and you wonder what job will they have you doing?")
            print(f"\nThey state you are from {recalledColony} so these are your choices of jobs.")
            print("\n\t1.Pilot")                                      #choice 13
            print("\n\t2.Commander")
            print("\n\t3.Recon")
            print("\n\t4.Engineer")
            try:
                success = int(input("\nChoose an option (1, 2, 3, or 4): "))
                if success < 1 or success > 4:
                    raise ValueError
            except ValueError:
                print("\n\tInvalid option. Please enter 1, 2, 3, or 4.")
                time.sleep(3)
                continue
            if success == 1:
                print(f"\nCongrats on picking your job Pilot! Now that you have picked your job {recalledName} "
                      "and now you have to go through basic training and be evaluated to see what is the best "
                      "fit.")
                print("\nPress Enter to continue...")
                characterJob = "Pilot"
                save_job(characterJob)
                input()
                self.Chapter2Moon()
            elif success == 2:
                print(f"\nCongrats on picking your job Commander! Now that you have picked your job "
                      f"{recalledName} and now you have to go through basic training and be evaluated to see "
                      "what is the best fit.")
                print("\nPress Enter to continue...")
                characterJob = "Commander"
                save_job(characterJob)
                input()
                self.Chapter2Moon()
            elif success == 3:
                print(f"\nCongrats on picking your job Recon! Now that you have picked your job {recalledName} "
                      "and now you have to go through basic training and be evaluated to see what is the best "
                      "fit.")
                print("\nPress Enter to continue...")
                characterJob = "Recon"
                save_job(characterJob)
                input()
                self.Chapter2Earth()
            elif success == 4:
                print(f"\nCongrats on picking your job Engineer! Now that you have picked your job "
                      f"{recalledName} and now you have to go through basic training and be evaluated to see "
                      "what is the best fit.")
                print("\nPress Enter to continue...")
                characterJob = "Engineer"
                save_job(characterJob)
                input()
                self.Chapter2Earth()
            break


if __name__ == "__main__":
    game = Game()
    game.chapter2()