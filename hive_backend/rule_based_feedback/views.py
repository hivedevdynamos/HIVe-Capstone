from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status
from admin_account.views import IsAdminUser
from .models import FeatureVariable, Rule, RuleCondition
from .serializers import FeatureVariableSerializer, EvaluateRulesInputSerializer, RuleFeedbackSerializer


@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_all_feature_variables(request):
    """
    API endpoint to retrieve all feature variables.
    """
    try:
        variables = FeatureVariable.objects.filter(
            variable_deactivated_at__isnull=True
        ).order_by('variable_id')

        serializer = FeatureVariableSerializer(variables, many=True)

        return Response(
            {
                'count': variables.count(),
                'results': serializer.data,
                'success': True,
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {'error': f'An error occurred while retrieving feature variables: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )



RISK_LEVEL_THRESHOLD = {
    'low':      0.40,
    'moderate': 0.60,
    'high':     0.80,
}


def evaluate_rule(rule: Rule, variable_scores: dict, risk_level: str) -> bool:
    conditions = rule.conditions.filter(
        con_risk_level=risk_level
    ).select_related('variable')

    if not conditions.exists():
        return False

    results = []
    for condition in conditions:
        variable_name = condition.variable.variable_name.lower()
        score = variable_scores.get(variable_name)

        if score is None:
            results.append(False)
            continue

        operator = condition.con_operator
        con_value = float(condition.con_value)

        if operator == '>=':
            results.append(score >= con_value)
        elif operator == '>':
            results.append(score > con_value)
        elif operator == '<=':
            results.append(score <= con_value)
        elif operator == '<':
            results.append(score < con_value)
        elif operator == '==':
            results.append(score == con_value)

    # Single condition — no logical operator needed
    if len(results) == 1:
        return results[0]

    logical_operator = conditions.first().con_logical_operator
    return all(results) if logical_operator == 'AND' else any(results)


@api_view(['POST'])
@permission_classes([AllowAny])
def evaluate_rules(request):
    """
    Evaluates rule-based feedback for a game session result.

    Request Body:
        - risk_level:      OLR risk level (low, moderate, high) — REQUIRED
        - variable_scores: Dict of normalized feature variable scores (0.0 - 1.0) — REQUIRED

    Returns top 2 matching rules sorted by priority with their feedback templates.
    """
    try:
        input_serializer = EvaluateRulesInputSerializer(data=request.data)
        if not input_serializer.is_valid():
            return Response(
                {'error': input_serializer.errors},
                status=status.HTTP_400_BAD_REQUEST
            )

        risk_level = input_serializer.validated_data['risk_level']
        variable_scores = input_serializer.validated_data['variable_scores']

        rules = Rule.objects.filter(
            rule_deactivated_at__isnull=True
        ).prefetch_related(
            'conditions__variable',
            'feedback_templates'
        ).order_by('rule_priority')

        matched_rules = []
        for rule in rules:
            if evaluate_rule(rule, variable_scores, risk_level):
                matched_rules.append(rule)
            if len(matched_rules) == 2:
                break

        serializer = RuleFeedbackSerializer(
            matched_rules,
            many=True,
            context={'risk_level': risk_level}
        )

        return Response(
            {
                'risk_level': risk_level,
                'count': len(matched_rules),
                'results': serializer.data,
                'success': True,
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {'error': f'An error occurred while evaluating rules: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )