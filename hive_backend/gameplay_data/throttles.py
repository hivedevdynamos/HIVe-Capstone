import hashlib

from rest_framework.throttling import SimpleRateThrottle


class GameIPRateThrottle(SimpleRateThrottle):
    """
    Generous per-IP ceiling for the game-facing endpoints.
    Many players can legitimately share one IP (a classroom or school behind a
    single router), so this is set well above the default 'anon' rate and only
    exists to stop a single address from hammering the API.
    """
    scope = 'game_ip'

    def get_cache_key(self, request, view):
        return self.cache_format % {
            'scope': self.scope,
            'ident': self.get_ident(request),  # honours NUM_PROXIES
        }


class GameTokenRateThrottle(SimpleRateThrottle):
    """
    Per-player limit keyed on sess_token (query string or body), so one
    player cannot exhaust the limit for everyone else on the same IP.
    Requests without a sess_token are not limited here (the IP ceiling still applies).
    """
    scope = 'game_token'

    def get_cache_key(self, request, view):
        token = request.query_params.get('sess_token')
        if not token:
            try:
                token = request.data.get('sess_token')
            except Exception:
                token = None
        if not token:
            return None
        # Hash so odd characters / long tokens never end up in the cache key
        ident = hashlib.sha256(str(token).encode()).hexdigest()
        return self.cache_format % {'scope': self.scope, 'ident': ident}


# Use on every game-facing view (replaces the default AnonRateThrottle for them)
GAME_THROTTLES = [GameIPRateThrottle, GameTokenRateThrottle]