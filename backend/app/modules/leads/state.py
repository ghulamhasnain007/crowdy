from app.errors import InvalidTransition
from app.shared.enums import Stage

ALLOWED: dict[Stage, set[Stage]] = {
    Stage.NEW_LEAD: {Stage.NEEDS_REVIEW, Stage.ESTIMATE_SENT, Stage.LOST},
    Stage.NEEDS_REVIEW: {Stage.ESTIMATE_SENT, Stage.LOST},
    Stage.ESTIMATE_SENT: {Stage.FOLLOW_UP, Stage.WON, Stage.LOST},
    Stage.FOLLOW_UP: {Stage.WON, Stage.LOST},
    Stage.WON: set(),
    Stage.LOST: set(),
}


def check_transition(current: str, target: Stage) -> None:
    if target not in ALLOWED[Stage(current)]:
        raise InvalidTransition(f"A deal in '{current}' cannot move to '{target.value}'")
