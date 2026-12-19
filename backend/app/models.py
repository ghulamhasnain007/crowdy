"""Imports every module's tables so Base.metadata is complete (used by Alembic and tests)."""
from app.modules.activities.models import Activity  # noqa: F401
from app.modules.audit.models import AuditLog  # noqa: F401
from app.modules.auth.models import User  # noqa: F401
from app.modules.contacts.models import Contact  # noqa: F401
from app.modules.deals.models import Deal  # noqa: F401
from app.modules.documents.models import Document  # noqa: F401
from app.modules.leads.models import Lead  # noqa: F401
from app.modules.jobs.models import BackgroundJob  # noqa: F401
from app.modules.marketing.models import AudienceSegment, Campaign, CampaignMember, WebForm  # noqa: F401
from app.modules.notifications.models import Notification  # noqa: F401
from app.modules.pipelines.models import Pipeline, PipelineStage  # noqa: F401
from app.modules.queries.models import Query, QueryMessage  # noqa: F401
from app.modules.settings.models import Setting  # noqa: F401
