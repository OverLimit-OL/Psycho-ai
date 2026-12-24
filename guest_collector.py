"""Daily abuse protection. Nothing is written to sessions or permanent storage."""

from datetime import datetime, timezone
import hashlib
import hmac
import ipaddress
import threading

from flask import current_app, request


class GuestCollector:
    @staticmethod
    def get_client_ip():
        # Only use the trusted socket address. Never trust arbitrary forwarded headers.
        try:
            address = ipaddress.ip_address(request.remote_addr)
            if address.version == 6:
                return str(
                    address.ipv4_mapped
                    or ipaddress.ip_network((address, 64), strict=False).network_address
                )
            return str(address)
        except (TypeError, ValueError):
            return None

    @staticmethod
    def hash_ip(ip_address, day):
        secret = current_app.config["SECRET_KEY"].encode()
        return hmac.new(
            secret, f"guest:{day}:{ip_address}".encode(), hashlib.sha256
        ).hexdigest()

    @classmethod
    def collect(cls):
        ip = cls.get_client_ip()
        if not ip:
            return None
        day = datetime.now(timezone.utc).date().isoformat()
        return day, cls.hash_ip(ip, day)


class DailyAllowance:
    """One atomic reservation per analysis across all threads in this process."""

    limit = 10

    def __init__(self):
        self.lock = threading.Lock()
        self.counts = {}
        self.day = ""

    def remaining(self, guest, reserve=False):
        day, key = guest
        with self.lock:
            if day > self.day:
                self.counts.clear()
                self.day = day
            if day != self.day:
                return None
            used = self.counts.get(key, 0)
            if reserve:
                if used >= self.limit:
                    return None
                used += 1
                self.counts[key] = used
            return self.limit - used

    def release(self, guest):
        day, key = guest
        with self.lock:
            if self.day == day and key in self.counts:
                self.counts[key] -= 1
                if not self.counts[key]:
                    del self.counts[key]
