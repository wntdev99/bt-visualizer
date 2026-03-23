from pydantic import BaseModel


class Settings(BaseModel):
    zmq_server_port: int = 1667
    zmq_publisher_port: int = 1668
    zmq_host: str = "localhost"
    status_poll_ms: int = 100
    blackboard_poll_ms: int = 500


settings = Settings()
