# Hub endpoint for the one-time demo

RetailX keeps the demo start time on the device AND asks the RetailX License Hub for it. Without the Hub part, "Clear data" or a reinstall
gives a new demo. Until the Hub has these two routes the app still works (it falls back to the device-only record).

| Call | Body / query | Reply |
|---|---|---|
| `POST /api/v1/license/trial` | `{machine_id, project_code}` | `{"started_at": <first start>}` - created now if this device never had a demo, otherwise the ORIGINAL time |
| `GET /api/v1/license/trial/{machine_id}?project_code=...` | - | `{"started_at": <time>}` or `{"started_at": null}`; never creates a record |

`started_at` may be unix seconds, unix milliseconds or an ISO date. The app keeps the earlier of the device and server times.
Key the record on `(machine_id, project_code)` and never delete or overwrite it.

## Sketch (FastAPI + SQLAlchemy, NOT tested against your Hub)
```python
class TrialDevice(Base):
    __tablename__ = "trial_devices"
    id = Column(Integer, primary_key=True)
    machine_id = Column(String, nullable=False)
    project_code = Column(String, nullable=False)
    started_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    __table_args__ = (UniqueConstraint("machine_id", "project_code"),)

@router.post("/trial")           # public, like /heartbeat
def trial_start(b: TrialIn, db: Session = Depends(get_db)):
    row = db.query(TrialDevice).filter_by(machine_id=b.machine_id, project_code=b.project_code).first()
    if not row:
        row = TrialDevice(machine_id=b.machine_id, project_code=b.project_code); db.add(row); db.commit(); db.refresh(row)
    return {"started_at": row.started_at.isoformat()}

@router.get("/trial/{machine_id}")
def trial_lookup(machine_id: str, project_code: str, db: Session = Depends(get_db)):
    row = db.query(TrialDevice).filter_by(machine_id=machine_id, project_code=project_code).first()
    return {"started_at": row.started_at.isoformat() if row else None}
```
