import logging
import uuid

log = logging.getLogger("notifications")


class ConsoleEmail:
    def send(self, to: str, subject: str, body: str) -> str:
        log.info("EMAIL to=%s subject=%s\n%s", to, subject, body)
        return f"console-{uuid.uuid4().hex[:8]}"


class ConsoleWhatsApp:
    def send(self, to: str, body: str) -> str:
        log.info("WHATSAPP to=%s\n%s", to, body)
        return f"console-{uuid.uuid4().hex[:8]}"
