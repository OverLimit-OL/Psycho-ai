
import hashlib
import hmac
import ipaddress
from datetime import datetime, timezone

from flask import request, current_app


class GuestCollector:

    @staticmethod
    def hash_ip(ip_address):
        """Create a privacy-preserving IP identifier."""

        if not ip_address:
            return None

        secret = current_app.config["SECRET_KEY"].encode()

        return hmac.new(
            secret,
            ip_address.encode(),
            hashlib.sha256
        ).hexdigest()

    @staticmethod
    def get_client_ip():
        """
        Get IP from Flask's remote_addr.

        Configure ProxyFix only when behind a trusted proxy.
        """

        ip = request.remote_addr

        try:
            return str(ipaddress.ip_address(ip))
        except (ValueError, TypeError):
            return None

    @staticmethod
    def collect():

        ip = GuestCollector.get_client_ip()
        user_agent = request.headers.get("User-Agent", "")

        metadata = {
            "network": {
                "ip_hash": GuestCollector.hash_ip(ip),
                "ip_version": (
                    ipaddress.ip_address(ip).version
                    if ip else None
                )
            },

            "browser": {
                "user_agent": user_agent,
                "accept_language": request.headers.get(
                    "Accept-Language"
                ),
                "accept_encoding": request.headers.get(
                    "Accept-Encoding"
                ),
                "sec_ch_ua": request.headers.get("Sec-CH-UA"),
                "sec_ch_ua_platform": request.headers.get(
                    "Sec-CH-UA-Platform"
                ),
                "sec_ch_ua_mobile": request.headers.get(
                    "Sec-CH-UA-Mobile"
                )
            },

            "request": {
                "method": request.method,
                "endpoint": request.endpoint,
                "content_length": request.content_length,
                "content_type": request.content_type,
                "is_secure": request.is_secure
            },

            "session": {
                "collected_at": datetime.now(
                    timezone.utc
                ).isoformat()
            }
        }

        return metadata
