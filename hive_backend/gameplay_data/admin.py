from django.contrib import admin
from .models import GameThread, GameLocation, GameBeat, BeatProgress, Npc, NpcDialogue, DialogueType, GameNarrator, GameOption, OptionVariable

admin.site.register(GameThread)
admin.site.register(GameLocation)
admin.site.register(GameBeat)
admin.site.register(BeatProgress)
admin.site.register(Npc)
admin.site.register(NpcDialogue)
admin.site.register(DialogueType)
admin.site.register(GameNarrator)
admin.site.register(GameOption)
admin.site.register(OptionVariable)