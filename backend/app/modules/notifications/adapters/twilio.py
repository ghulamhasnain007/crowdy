import httpx


class TwilioWhatsApp:
    """Twilio WhatsApp sandbox for the demo. Live use needs the WhatsApp Business Platform with approved templates."""

    def __init__(self, account_sid: str, auth_token: str, sender: str):
        self.sid, self.token, self.sender = account_sid, auth_token, sender

    def send(self, to: str, body: str) -> str:
        response = httpx.post(
            f"https://api.twilio.com/2010-04-01/Accounts/{self.sid}/Messages.json",
            auth=(self.sid, self.token),
            data={"From": f"whatsapp:{self.sender}", "To": f"whatsapp:{to}", "Body": body},
            timeout=20,
        )
        response.raise_for_status()
        return response.json().get("sid", "")
