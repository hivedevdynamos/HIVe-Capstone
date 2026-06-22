from django.contrib import admin
from .models import FeatureVariable, Rule, RuleCondition

admin.register(FeatureVariable)
admin.register(Rule)
admin.register(RuleCondition)