from typing import Protocol


class EmailSender(Protocol):
    def send(self, to: str, subject: str, body: str) -> str: ...


class WhatsAppSender(Protocol):
    def send(self, to: str, body: str) -> str: ...
