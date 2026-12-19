from apscheduler.schedulers.background import BackgroundScheduler

from app.config import Config
from app.workflow.crm_workflow import CRMWorkflow


def start_scheduler(workflow: CRMWorkflow, cfg: Config) -> BackgroundScheduler:
    scheduler = BackgroundScheduler(timezone="UTC")
    # Scheduler placeholder for future SLA alerting / periodic CRM tasks
    scheduler.start()
    return scheduler
