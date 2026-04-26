from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0002_profile_profile_picture"),
    ]

    operations = [
        migrations.CreateModel(
            name="SkillAlert",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("query", models.CharField(max_length=120)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("profile", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="skill_alerts", to="api.profile")),
            ],
            options={
                "ordering": ["-created_at"],
                "unique_together": {("profile", "query")},
            },
        ),
    ]
