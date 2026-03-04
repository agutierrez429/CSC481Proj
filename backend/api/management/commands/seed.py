from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from api.models import Profile, Community, Post, MessageThread, Message

class Command(BaseCommand):
    help = "Seed demo users/data"

    def handle(self, *args, **options):
        demo = [
            ("alex", "Alex Rivera", "Guitar lessons & basic music theory", "San Jose", "CA"),
            ("maya", "Maya Chen", "Resume reviews + interview practice", "San Jose", "CA"),
            ("sam", "Sam Patel", "Carpentry / small home repairs", "Oakland", "CA"),
            ("alexis", "Alexis Gutierrez", "Automotive Mechanic", "Montclair", "CA"),
            ("ethan", "Ethan Henderson", "Coding Lessons", "Carson", "CA"),
<<<<<<< Updated upstream
            ("jesse","Jesse Quintero","Mechanical maintenance and Computer Building","Paramount","CA"),
            ("esteban", "Esteban Nino", "Cook and Tutor", "Los Angeles", "CA")
=======
            ("Jesse","Jesse Quintero","Mechanical maintenance and Computer Building","Paramount","CA"),
            ("esteban", "Esteban Nino", "Cook and Tutor", "Los Angeles", "CA"),
            ("ant", "Anthony Chavez", "Super Smash Bro's Ultimate","Los Angeles", "CA"),
>>>>>>> Stashed changes
        ]
        password = "password123"

        for username, display_name, skill, city, state in demo:
            user, created = User.objects.get_or_create(username=username)
            if created:
                user.set_password(password)
                user.save()

            community, _ = Community.objects.get_or_create(
                city=city, state=state, defaults={"name": f"{city}, {state}"}
            )

            Profile.objects.get_or_create(
                user=user,
                defaults={
                    "display_name": display_name,
                    "skill_description": skill,
                    "city": city,
                    "state": state,
                    "community": community,
                }
            )

        # simple posts
        alex = User.objects.get(username="alex").profile
        maya = User.objects.get(username="maya").profile
        sam = User.objects.get(username="sam").profile
        alexis = User.objects.get(username="alexis").profile
        ethan = User.objects.get(username="ethan").profile
        esteban = User.objects.get(username="esteban").profile
<<<<<<< Updated upstream
        jesse = User.objects.get(username="jesse").profile
=======
        ant = User.objects.get(username="ant").profile

>>>>>>> Stashed changes

        if not Post.objects.exists():
            Post.objects.create(author=alex, community=alex.community, content="Hey! I can teach beginner guitar. DM me!")
            Post.objects.create(author=maya, community=maya.community, content="Happy to review resumes this week. Post or message.")
            Post.objects.create(author=sam, community=sam.community, content="I can help fix shelves/doors on weekends.")
            Post.objects.create(author=alexis, community=alexis.community, content="I can help with basic car maintenance and repairs. Let me know if you need help!")
            Post.objects.create(author=ethan, community=ethan.community, content="I can teach you how to code in Python. Message me!")
            Post.objects.create(author=esteban, community=esteban.community, content="Need something hearty to eat or help with assignments, reach out!")
<<<<<<< Updated upstream
            Post.objects.create(author=jesse, community=jesse.community, content="I can help with mechanical maintenance and computer building. Let me know if you need assistance!")
=======
            Post.objects.create(author=ant, community = ant.community, content="I just want to play against someone!")
>>>>>>> Stashed changes

        # sample thread + messages
        a, b = MessageThread.normalize_pair(alex, maya)
        thread, _ = MessageThread.objects.get_or_create(a=a, b=b)
        if not thread.messages.exists():
            Message.objects.create(thread=thread, sender=alex, body="Hi Maya—could you review my resume?")
            Message.objects.create(thread=thread, sender=maya, body="Sure! Send it over and tell me what roles you're applying for.")

<<<<<<< Updated upstream
        self.stdout.write(self.style.SUCCESS("Seed complete. Demo users: alex/maya/sam/ethan/esteban/jesse (password123)"))
=======
        self.stdout.write(self.style.SUCCESS("Seed complete. Demo users: alex/maya/sam/ethan/esteban/jesse/ant (password123)"))
>>>>>>> Stashed changes
