"""Abstract base class for all BT monitor transport backends."""
from abc import ABC, abstractmethod


class BTMonitorBackend(ABC):

    @abstractmethod
    async def connect(self, **kwargs) -> None:
        ...

    @abstractmethod
    async def disconnect(self) -> None:
        ...

    @property
    @abstractmethod
    def connected(self) -> bool:
        ...

    @abstractmethod
    async def get_full_tree(self) -> str:
        ...

    @abstractmethod
    async def get_status(self) -> dict[int, tuple[str, str | None]]:
        ...

    @abstractmethod
    async def get_blackboard(self, bb_name: str = "") -> dict:
        ...

    @abstractmethod
    async def insert_hook(self, hook_json: str) -> None:
        ...

    @abstractmethod
    async def remove_hook(self, hook_json: str) -> None:
        ...

    @abstractmethod
    async def unlock_breakpoint(self, unlock_json: str) -> None:
        ...

    @abstractmethod
    async def get_hooks_dump(self) -> str:
        ...

    @abstractmethod
    async def remove_all_hooks(self) -> None:
        ...

    @abstractmethod
    async def toggle_recording(self, enable: bool) -> int:
        ...

    @abstractmethod
    async def get_transitions(self) -> bytes:
        ...

    @abstractmethod
    async def poll_breakpoint_notification(self) -> bytes | None:
        ...

    @property
    def supports_hooks(self) -> bool:
        return False

    @property
    def supports_recording(self) -> bool:
        return False
