from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status
from admin_account.views import IsAdminUser
from .models import FeatureVariable
from .serializers import FeatureVariableSerializer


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
