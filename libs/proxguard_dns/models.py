from enum import Enum
from typing import List, Optional, Union, Literal
from pydantic import BaseModel, Field, field_validator

class DNSRecordType(str, Enum):
    A = "A"
    AAAA = "AAAA"
    CNAME = "CNAME"
    TXT = "TXT"
    MX = "MX"
    NS = "NS"
    SRV = "SRV"
    CAA = "CAA"
    PTR = "PTR"

class BaseRecord(BaseModel):
    name: str = Field(..., description="Record name (e.g., 'www', '@', 'mail')")
    ttl: int = Field(3600, description="Time to Live in seconds")
    type: DNSRecordType

class ARecord(BaseRecord):
    type: Literal[DNSRecordType.A] = DNSRecordType.A
    value: str = Field(..., description="IPv4 Address")

class AAAARecord(BaseRecord):
    type: Literal[DNSRecordType.AAAA] = DNSRecordType.AAAA
    value: str = Field(..., description="IPv6 Address")

class CNAMERecord(BaseRecord):
    type: Literal[DNSRecordType.CNAME] = DNSRecordType.CNAME
    value: str = Field(..., description="Canonical Name target")

class TXTRecord(BaseRecord):
    type: Literal[DNSRecordType.TXT] = DNSRecordType.TXT
    value: str = Field(..., description="Text content")

class MXRecord(BaseRecord):
    type: Literal[DNSRecordType.MX] = DNSRecordType.MX
    priority: int = Field(..., description="Priority (lower is higher preference)")
    value: str = Field(..., description="Mail Server hostname")

class NSRecord(BaseRecord):
    type: Literal[DNSRecordType.NS] = DNSRecordType.NS
    value: str = Field(..., description="Nameserver hostname")

class SRVRecord(BaseRecord):
    type: Literal[DNSRecordType.SRV] = DNSRecordType.SRV
    priority: int
    weight: int
    port: int
    target: str

class CAARecord(BaseRecord):
    type: Literal[DNSRecordType.CAA] = DNSRecordType.CAA
    flags: int
    tag: str
    value: str

class PTRRecord(BaseRecord):
    type: Literal[DNSRecordType.PTR] = DNSRecordType.PTR
    value: str

DNSRecord = Union[
    ARecord, 
    AAAARecord, 
    CNAMERecord, 
    TXTRecord, 
    MXRecord, 
    NSRecord, 
    SRVRecord, 
    CAARecord, 
    PTRRecord
]

class DNSZone(BaseModel):
    domain: str = Field(..., description="Zone domain name (e.g., 'example.com')")
    records: List[DNSRecord] = Field(default_factory=list)

    @field_validator("domain")
    def validate_domain(cls, v):
        return v.lower().rstrip(".")
