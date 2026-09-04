from rest_framework import serializers
from .models import CasesProvince, PerProvince, CasesAgeGroup, PerAgeGroup


class PerProvinceSerializer(serializers.ModelSerializer):
    class Meta:
        model  = PerProvince
        fields = [
            "per_prov_id",
            "per_prov_location",
            "per_prov_year",
            "per_prov_cases",
        ]


class CasesProvinceSerializer(serializers.ModelSerializer):
    rows       = PerProvinceSerializer(source="per_province", many=True, read_only=True)
    updated_by = serializers.SerializerMethodField()
    proof      = serializers.SerializerMethodField()

    def get_updated_by(self, obj):
        return str(obj.updated_by) if obj.updated_by else None

    def get_proof(self, obj):
        return obj.case_prov_proof.name if obj.case_prov_proof else None

    class Meta:
        model  = CasesProvince
        fields = [
            "case_prov_id",
            "case_prov_title",
            "case_prov_start_date",
            "case_prov_end_date",
            "case_prov_total",
            "case_prov_source",
            "proof",
            "case_prov_status",
            "case_prov_created_at",
            "case_prov_updated_at",
            "updated_by",
            "rows",
        ]


class PerAgeGroupSerializer(serializers.ModelSerializer):
    class Meta:
        model  = PerAgeGroup
        fields = [
            "per_ag_id",
            "per_ag_age_group",
            "per_ag_female",
            "per_ag_male",
            "per_ag_total",
        ]


class CasesAgeGroupSerializer(serializers.ModelSerializer):
    rows       = PerAgeGroupSerializer(source="per_age_group", many=True, read_only=True)
    updated_by = serializers.SerializerMethodField()
    proof      = serializers.SerializerMethodField()

    def get_updated_by(self, obj):
        return str(obj.updated_by) if obj.updated_by else None

    def get_proof(self, obj):
        return obj.case_ag_proof.name if obj.case_ag_proof else None

    class Meta:
        model  = CasesAgeGroup
        fields = [
            "case_ag_id",
            "case_ag_title",
            "case_ag_start_date",
            "case_ag_end_date",
            "case_ag_total",
            "case_ag_source",
            "proof",
            "case_ag_status",
            "case_ag_created_at",
            "case_ag_updated_at",
            "updated_by",
            "rows",
        ]