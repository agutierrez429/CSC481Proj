from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from api.models import Profile, Community, Post, MessageThread, Message, Review
from api.locations import get_city_coords

class Command(BaseCommand):
    help = "Seed demo users/data"

    def handle(self, *args, **options):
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

            latitude, longitude = get_city_coords(city, state)
            community, community_created = Community.objects.get_or_create(
                city=city,
                state=state,
                defaults={
                    "name": f"{city}, {state}",
                    "latitude": latitude,
                    "longitude": longitude,
                },
            )
            if not community_created:
                changed_fields = []
                if community.latitude is None and latitude is not None:
                    community.latitude = latitude
                    changed_fields.append("latitude")
                if community.longitude is None and longitude is not None:
                    community.longitude = longitude
                    changed_fields.append("longitude")
                if changed_fields:
                    community.save(update_fields=changed_fields)

            profile, profile_created = Profile.objects.get_or_create(
                user=user,
                defaults={
                    "display_name": display_name,
                    "skill_description": skill,
                    "city": city,
                    "state": state,
                    "latitude": profile_lat,
                    "longitude": profile_lng,
                    "community": community,
                }
            )
            if not profile_created:
                changed_fields = []
                if profile.latitude is None:
                    profile.latitude = profile_lat
                    changed_fields.append("latitude")
                if profile.longitude is None:
                    profile.longitude = profile_lng
                    changed_fields.append("longitude")
                if profile.community_id is None:
                    profile.community = community
                    changed_fields.append("community")
                if changed_fields:
                    profile.save(update_fields=changed_fields)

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

        review_seeds = [
            (alex, maya, "5.0", "Maya gave clear, specific resume feedback and helped me tighten every bullet."),
            (sam, maya, "4.8", "Really useful interview prep. The mock questions felt practical."),
            (ethan, maya, "4.9", "Great advice on tailoring a resume for entry-level tech roles."),
            (esteban, maya, "4.7", "Fast, thoughtful, and easy to work with."),
            (maya, ethan, "5.0", "Ethan explained Python in a way that finally made loops click."),
            (alexis, ethan, "4.8", "Patient tutor and very organized examples."),
            (jesse, ethan, "4.7", "Helped me debug a small project and understand the fix."),
            (ant, ethan, "4.6", "Good coding lesson with helpful practice problems."),
            (maya, alex, "4.7", "Alex is patient and makes beginner guitar feel approachable."),
            (esteban, alex, "4.5", "Helpful music theory tips and a relaxed teaching style."),
            (ethan, alex, "4.4", "Good lesson, especially for chord transitions."),
            (alex, sam, "4.4", "Sam fixed a shelf quickly and explained what went wrong."),
            (maya, sam, "4.2", "Solid repair help and clear communication."),
            (sam, alexis, "4.8", "Alexis gave great advice on basic car maintenance."),
            (jesse, alexis, "4.6", "Helpful, practical mechanic guidance."),
            (alexis, jesse, "4.3", "Jesse knows his way around PC parts and setup."),
            (ethan, jesse, "4.1", "Good computer-building help with a few useful maintenance tips."),
            (ant, esteban, "4.0", "The tutoring was helpful and the meal prep advice was a bonus."),
            (maya, esteban, "3.8", "Helpful session, though scheduling took a little back and forth."),
            (alex, ant, "3.7", "Fun match practice and good game tips."),
        ]

        for reviewer, reviewee, rating, comment in review_seeds:
            Review.objects.update_or_create(
                reviewer=reviewer,
                reviewee=reviewee,
                defaults={
                    "rating": rating,
                    "comment": comment,
                },
            )

        # sample thread + messages
        a, b = MessageThread.normalize_pair(alex, maya)
        thread, _ = MessageThread.objects.get_or_create(a=a, b=b)
        if not thread.messages.exists():
            Message.objects.create(thread=thread, sender=alex, body="Hi Maya, could you review my resume?")
            Message.objects.create(thread=thread, sender=maya, body="Sure! Send it over and tell me what roles you're applying for.")

        self.stdout.write(self.style.SUCCESS("Seed complete. Demo users: alex/maya/sam/alexis/ethan/esteban/jesse/ant (password123)"))
