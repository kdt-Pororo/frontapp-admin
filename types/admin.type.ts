export type ReviewStatus="PENDING"|"APPROVED"|"REJECTED";
export type AnalysisLevel="REVIEW"|"NO_SIGNAL"|"UNAVAILABLE";
export interface LicenseAnalysisDTO{
 level:AnalysisLevel;analyzed_at:string;
 metadata:{level:AnalysisLevel;reasons:{stage:string;code:string;message:string}[];analyzer_version:string};
 model:{status:"DONE"|"SKIPPED"|"FAILED";version:string|null;result:{label:string;label_name:string;scores:Record<string,number>}|null};
}
export interface DoctorReviewDTO{
 license_analysis?:LicenseAnalysisDTO|null;
 /** 디자인의 직종 · 가입 경로 항목. 백엔드 응답에 포함되면 표시합니다. */
 doctor_profession?:string|null;provider?:string|null;
 id:number;doctor_name:string;doctor_email:string;doctor_phone:string;doctor_hospital:string;doctor_license_number:string|null;
 verification_status:ReviewStatus;submission_version:number;submitted_at:string|null;reviewed_at:string|null;rejection_reason:string|null;has_evidence:boolean;
 reviews?:{decision:ReviewStatus;reviewer:string;reason:string|null;submission_version:number;reviewed_at:string}[];
}
export interface DoctorReviewListDTO{items:DoctorReviewDTO[];total:number;page:number;page_size:number;}

export type AdminMenuKey="dashboard"|"doctors"|"members"|"reports"|"record-access"|"hospitals"|"shop"|"admins";
export type AdminBadgeKey="doctors"|"reports";
export type QueueTone="warn"|"danger"|"plain";
export interface AdminMenuItem{key:AdminMenuKey;label:string;href:string;badge?:AdminBadgeKey;}
export interface AdminMenuGroup{title:string;items:AdminMenuItem[];}
export type AdminBadgeCountDTO=Record<AdminBadgeKey,number>;
export interface DashboardQueueDTO{key:string;label:string;count:number;note:string;href:string;tone:QueueTone;}
export interface DashboardStatDTO{label:string;value:string;note:string;}
export interface DashboardApplicantDTO{id:number;doctor_name:string;doctor_hospital:string;doctor_profession:string;submission_version:number;submitted_at:string;verification_status:ReviewStatus;/** 계정 상태. 응답에 없으면 활성으로 표시합니다. */account_status?:MemberStatus;}
export interface DashboardRiskRunDTO{status:string;label:string;count:number;ratio:number;}
export interface DashboardAuditDTO{reviewed_at:string;reviewer:string;target:string;action:string;tone:QueueTone;reason:string;}
export interface DashboardSummaryDTO{
 generated_at:string;badges:AdminBadgeCountDTO;queue:DashboardQueueDTO[];stats:DashboardStatDTO[];
 applicants:DashboardApplicantDTO[];risk_runs:DashboardRiskRunDTO[];audits:DashboardAuditDTO[];
}

export interface PageDTO{total:number;page:number;page_size:number;}
export interface MemberQuery{q?:string;field?:"name"|"nickname"|"email"|"code";joined_from?:string;joined_to?:string;provider?:string;status?:string;pregnancy?:string;guardian?:string;sort?:"new"|"old";page:number;}
export type MemberStatus="ACTIVE"|"WITHDRAWN";
export interface MemberDTO{id:number;name:string;nickname:string;provider:string;phone:string;pregnancy:"PREBIRTH"|"BIRTH"|"NONE";pregnancy_label:string;guardians:number;status:MemberStatus;joined_at:string;}
export interface MemberListDTO extends PageDTO{items:MemberDTO[];}
export type AccessStatus="PENDING"|"APPROVED"|"EXPIRED"|"REVOKED"|"REJECTED"|"CANCELLED";
export interface RecordAccessItemDTO{id:number;code:string;doctor_name:string;doctor_hospital:string;pregnancy_code:string;purpose:string;status:AccessStatus;decided_at:string|null;expires_at:string|null;revoked_at:string|null;views:number;}
export interface RecordAccessEventDTO{occurred_at:string;code:string;doctor_name:string;action:string;action_label:string;scope:string;hash:string;}
export interface RecordAccessDTO extends PageDTO{stats:{valid:number;expiring:number;pending:number;revoked_month:number};items:RecordAccessItemDTO[];events:RecordAccessEventDTO[];}
export type HospitalTab="UNCONFIRMED"|"NOGEO"|"OFF"|"ALL";
export type PrenatalStatus="AVAILABLE"|"UNAVAILABLE"|"UNCONFIRMED";
export interface HospitalDTO{id:number;name:string;type:string;address:string;from_delivery_list:boolean;from_obgyn_list:boolean;night_service:boolean|null;specialists:number|null;has_geo:boolean;prenatal_service_status:PrenatalStatus;is_active:boolean;}
export interface HospitalListDTO extends PageDTO{stats:{total:number;delivery:number;obgyn:number;both:number;unconfirmed:number;nogeo:number;off:number};tabs:Record<HospitalTab,number>;items:HospitalDTO[];}
export interface ProductDTO{id:number;name:string;category:string;seller:string;price:number;visible:boolean;orders:number;}
export interface ProductListDTO extends PageDTO{stats:{visible:number;hidden:number;sellers:number;total:number};categories:string[];items:ProductDTO[];}
export type OrderStatus="PLACED"|"UNSHIPPED"|"ONDELIVERY"|"COMPLETE"|"CANCELLED";
export interface OrderDTO{id:number;user_name:string;product_name:string;quantity:number;amount:number;status:OrderStatus;created_at:string;shipped_at:string|null;delivered_at:string|null;cancelled_at:string|null;}
export interface OrderListDTO extends PageDTO{stats:{unshipped:number;ondelivery:number;complete_month:number;cancelled:number;total:number};items:OrderDTO[];}
export type ReportReason="MEDICAL_MISINFO"|"ADVERTISING"|"ABUSE"|"PRIVACY"|"ETC";
export type ReportAction="BLOCK"|"KEEP"|"ASK"|"DISMISS";
export interface ReportedPostDTO{post_id:number;title:string;content:string;category:string;status:string;writer:string;writer_type:string;created_at:string;like:number;comments:number;report_count:number;main_reason:ReportReason;reports:{id:number;reason:ReportReason;note:string;created_at:string}[];blocked_by?:string|null;blocked_reason?:string|null;blocked_at?:string|null;}
export interface ReportListDTO{items:ReportedPostDTO[];total:number;}
export type AdminRole="SUPER"|"REVIEWER"|"OPERATOR"|"AUDITOR";
export interface AdminAccountDTO{username:string;name:string;role:AdminRole;is_active:boolean;created_at:string;}

export type ForgeryLevel = "NO_SIGNAL" | "REVIEW" | "HIGH_RISK";
export interface ImageForgeryResultDTO {
  level: ForgeryLevel; level_name: string; score: number; seg_max: number;
  thresholds: { review: number; high_risk: number; calibrated: boolean };
  regions: { x: number; y: number; w: number; h: number; score: number; area_ratio: number }[];
  heatmap_png: string | null;
  image: { sha256: string; width: number; height: number };
  model: { version: string; device: string };
  warnings: string[];
}
export interface ImageForgeryDTO { status: "DONE" | "FAILED"; result: ImageForgeryResultDTO | null }
