"""Structured application logging with sensitive-value redaction."""

import logging
import re

_SECRET_PATTERN = re.compile(
    r"(password|secret|token|api_key|app_password)=([^\s&]+)",
    re.IGNORECASE,
)


class RedactingFilter(logging.Filter):
    """Mask common secret key=value pairs in log messages."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = _SECRET_PATTERN.sub(r"\1=***REDACTED***", record.msg)
        return True


def configure_logging(level: str = "INFO") -> None:
    """Configure root logging format and redaction filter."""
    numeric_level = getattr(logging, level.upper(), logging.INFO)
    logging.basicConfig(
        level=numeric_level,
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    )
    root_logger = logging.getLogger()
    root_logger.addFilter(RedactingFilter())
