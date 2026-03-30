from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from api.models import Profile, Community, Post, MessageThread, Message


class Command(BaseCommand):
    help = "Seed demo users/data"

    def handle(self, *args, **options):
        CITY_COORDS = {
            ("San Jose", "CA"): (37.3382, -121.8863),
            ("Oakland", "CA"): (37.8044, -122.2711),
            ("Montclair", "CA"): (34.0775, -117.6898),
            ("Carson", "CA"): (33.8317, -118.2820),
            ("Paramount", "CA"): (33.8895, -118.1598),
            ("Los Angeles", "CA"): (34.0522, -118.2437),
        }

        demo = [
            ("alex", "Alex Rivera", "Guitar lessons & basic music theory", "San Jose", "CA", 37.3388, -121.8855),
            ("maya", "Maya Chen", "Resume reviews + interview practice", "San Jose", "CA", 37.3369, -121.8882),
            ("sam", "Sam Patel", "Carpentry / small home repairs", "Oakland", "CA", 37.8048, -122.2702),
            ("alexis", "Alexis Gutierrez", "Automotive Mechanic", "Montclair", "CA", 34.0768, -117.6888),
            ("ethan", "Ethan Henderson", "Coding Lessons", "Carson", "CA", 33.8325, -118.2811),
            ("jesse", "Jesse Quintero", "Mechanical maintenance and Computer Building", "Paramount", "CA", 33.8902, -118.1606),
            ("esteban", "Esteban Nino", "Cook and Tutor", "Los Angeles", "CA", 34.0530, -118.2442),
            ("ant", "Anthony Chavez", "Super Smash Bro's Ultimate", "Los Angeles", "CA", 34.0510, -118.2428),
        ]

        password = "password123"

        for username, display_name, skill, city, state, profile_lat, profile_lng in demo:
            user, created = User.objects.get_or_create(username=username)
            if created:
                user.set_password(password)
                user.save()

            lat, lng = CITY_COORDS.get((city, state), (None, None))

            community, community_created = Community.objects.get_or_create(
                city=city,
                state=state,
                defaults={
                    "name": f"{city}, {state}",
                    "latitude": lat,
                    "longitude": lng,
                },
            )

            if not community_created:
                changed = False

                if community.latitude is None and lat is not None:
                    community.latitude = lat
                    changed = True

                if community.longitude is None and lng is not None:
                    community.longitude = lng
                    changed = True

                if changed:
                    community.save()

            Profile.objects.get_or_create(
                user=user,
                defaults={
                    "display_name": display_name,
                    "skill_description": skill,
                    "city": city,
                    "state": state,
                    "latitude": profile_lat,
                    "longitude": profile_lng,
                    "community": community,
                },
            )

        # simple posts
        alex = User.objects.get(username="alex").profile
        maya = User.objects.get(username="maya").profile
        sam = User.objects.get(username="sam").profile
        alexis = User.objects.get(username="alexis").profile
        ethan = User.objects.get(username="ethan").profile
        esteban = User.objects.get(username="esteban").profile
        jesse = User.objects.get(username="jesse").profile
        ant = User.objects.get(username="ant").profile

        if not Post.objects.exists():
            Post.objects.create(author=alex, community=alex.community, content="Hey! I can teach beginner guitar. DM me!")
            Post.objects.create(author=maya, community=maya.community, content="Happy to review resumes this week. Post or message.")
            Post.objects.create(author=sam, community=sam.community, content="I can help fix shelves/doors on weekends.")
            Post.objects.create(author=alexis, community=alexis.community, content="I can help with basic car maintenance and repairs. Let me know if you need help!")
            Post.objects.create(author=ethan, community=ethan.community, content="I can teach you how to code in Python. Message me!")
            Post.objects.create(author=esteban, community=esteban.community, content="Need something hearty to eat or help with assignments, reach out!")
            Post.objects.create(author=jesse, community=jesse.community, content="I can help with mechanical maintenance and computer building. Let me know if you need assistance!")
            Post.objects.create(author=ant, community=ant.community, content="I just want to play against someone!")

        # sample thread + messages
        a, b = MessageThread.normalize_pair(alex, maya)
        thread, _ = MessageThread.objects.get_or_create(a=a, b=b)

        if not thread.messages.exists():
            Message.objects.create(thread=thread, sender=alex, body="Hi Maya—could you review my resume?")
            Message.objects.create(thread=thread, sender=maya, body="Sure! Send it over and tell me what roles you're applying for.")

        self.stdout.write(
            self.style.SUCCESS(
                "Seed complete. Demo users: alex/maya/sam/alexis/ethan/esteban/jesse/ant (password123)"
            )
        )