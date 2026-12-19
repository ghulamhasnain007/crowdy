from apscheduler.schedulers.background import BackgroundScheduler

from app.config import Config
from app.workflow.crm_workflow import CRMWorkflow


def start_scheduler(workflow: CRMWorkflow, cfg: Config) -> BackgroundScheduler:
    scheduler = BackgroundScheduler(timezone="UTC")
    scheduler.add_job(
        workflow.process_pending_jobs,
        "interval",
        seconds=max(1, cfg.job_poll_interval_seconds),
        id="process-durable-jobs",
        max_instances=1,
        coalesce=True,
    )
    scheduler.start()
    return scheduler
