from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, StrictBool, StrictStr


class Theme(BaseModel):
    model_config = ConfigDict(extra="forbid")
    question: str = Field(default="#2a222b", pattern=r"^#[0-9a-fA-F]{6}$")
    answer: str = Field(default="#3c323e", pattern=r"^#[0-9a-fA-F]{6}$")
    button: str = Field(default="#3c323e", pattern=r"^#[0-9a-fA-F]{6}$")
    button_text: str = Field(default="#ffffff", pattern=r"^#[0-9a-fA-F]{6}$")
    background: str = Field(default="#ffffff", pattern=r"^#[0-9a-fA-F]{6}$")
    font: Literal["inter", "system", "serif"] = "inter"


class Ending(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(default="Thanks for your time.", min_length=1, max_length=200)
    message: str = Field(
        default="Your response has been sent. You’ve made a difference.", max_length=1000
    )


class FormConfig(BaseModel):
    model_config = ConfigDict(extra="forbid")
    theme: Theme = Field(default_factory=Theme)
    ending: Ending = Field(default_factory=Ending)


class BranchRule(BaseModel):
    model_config = ConfigDict(extra="forbid")
    value: StrictStr | StrictBool
    target: str
