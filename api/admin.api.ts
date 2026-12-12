import type {ImageForgeryDTO,AdminBadgeCountDTO,DashboardSummaryDTO,DoctorReviewDTO,DoctorReviewListDTO,HospitalListDTO,HospitalTab,MemberListDTO,MemberQuery,OrderListDTO,OrderStatus,PrenatalStatus,ProductListDTO,RecordAccessDTO,ReportAction,ReportListDTO,ReviewStatus,AdminRole,AdminAccountDTO} from "@/types/admin.type";
const BACKEND=(process.env.NEXT_PUBLIC_BACKEND_URL||"http://localhost:10000").replace(/\/$/,"");
export class AdminApiError extends Error{constructor(public status:number,message:string){super(message);}}
// 관리자 세션 쿠키를 포함해 요청하고 HTTP 오류와 공통 응답 형식 오류를 구분합니다.
async function request<T>(path:string,method="GET",data?:unknown,signal?:AbortSignal):Promise<T>{
 const response=await fetch(BACKEND+"/admin"+path,{method,credentials:"include",cache:"no-store",signal,...(data===undefined?{}:{headers:{"Content-Type":"application/json"},body:JSON.stringify(data)})});
 const body=await response.json().catch(()=>null);
 if(!response.ok)throw new AdminApiError(response.status,typeof body?.detail==="string"?body.detail:"요청을 처리하지 못했습니다.");
 if(!body?.success)throw new AdminApiError(502,"응답을 확인하지 못했습니다.");
 return body.data;
}
export const adminSessionApi=(signal?:AbortSignal)=>request<{username:string}>("/session","GET",undefined,signal);
export const adminLoginApi=(username:string,password:string)=>request("/login","POST",{username,password});
export const adminLogoutApi=()=>request("/logout","POST");
export const listDoctorsApi=(status:ReviewStatus,page:number,signal?:AbortSignal)=>request<DoctorReviewListDTO>("/doctors?status="+status+"&page="+page,"GET",undefined,signal);
export const doctorDetailApi=(id:number,signal?:AbortSignal)=>request<DoctorReviewDTO>("/doctors/"+id,"GET",undefined,signal);
export const doctorLicenseApi=(id:number,signal?:AbortSignal)=>request<{url:string;expires_in:number}>("/doctors/"+id+"/license-url","GET",undefined,signal);
export const doctorForgeryCheckApi=(id:number,signal?:AbortSignal)=>request<ImageForgeryDTO>("/doctors/"+id+"/license-forgery-check","POST",undefined,signal);
export const reviewDoctorApi=(doctor:DoctorReviewDTO,decision:"APPROVED"|"REJECTED",reason:string)=>request<DoctorReviewDTO>("/doctors/"+doctor.id+"/review","POST",{decision,reason,submission_version:doctor.submission_version});

export const dashboardSummaryApi=(signal?:AbortSignal)=>request<DashboardSummaryDTO>("/dashboard","GET",undefined,signal);
export const adminBadgesApi=(signal?:AbortSignal)=>request<AdminBadgeCountDTO>("/badges","GET",undefined,signal);

const qs=(params:Record<string,string|number|undefined>)=>{
 const search=new URLSearchParams();
 for(const [k,v] of Object.entries(params))if(v!==undefined&&v!=="")search.set(k,String(v));
 const text=search.toString();
 return text?"?"+text:"";
};
export const listMembersApi=(params:MemberQuery,signal?:AbortSignal)=>request<MemberListDTO>("/members"+qs({...params}),"GET",undefined,signal);
export const updateMemberStatusApi=(ids:number[],action:"SUSPEND"|"RESTORE")=>request<{updated:number}>("/members/status","POST",{ids,action});
/** 선택한 회원에게만 알람을 보냅니다. 백엔드 POST /members/notify 필요. */
export type MemberNotifyTarget={ids:number[]}|{all_matching:true;filter:Pick<MemberQuery,"q"|"joined_from"|"joined_to"|"provider"|"status"|"pregnancy"|"guardian">};
export const notifyMembersApi=(target:MemberNotifyTarget,title:string,body:string)=>request<{sent:number}>("/members/notify","POST",{...("ids" in target?target:{all_matching:true,...target.filter}),title,body});
export const recordAccessApi=(params:{status?:string;q?:string;page:number},signal?:AbortSignal)=>request<RecordAccessDTO>("/record-access"+qs(params),"GET",undefined,signal);
export const revokeRecordAccessApi=(id:number)=>request<{id:number;status:string}>("/record-access/"+id+"/revoke","POST");
export const listHospitalsApi=(params:{tab:HospitalTab;q?:string;page:number},signal?:AbortSignal)=>request<HospitalListDTO>("/hospitals"+qs(params),"GET",undefined,signal);
/** 선택한 병원(ids) 또는 현재 탭 · 검색어에 맞는 병원 전체(all_matching)를 한 번에 수정합니다. 백엔드 POST /hospitals/bulk. */
export const bulkUpdateHospitalsApi=(values:{ids?:number[];all_matching?:boolean;tab?:HospitalTab;q?:string;prenatal_service_status?:PrenatalStatus;is_active?:boolean})=>request<{updated:number}>("/hospitals/bulk","POST",values);
export const updateHospitalApi=(id:number,values:{prenatal_service_status?:PrenatalStatus;is_active?:boolean})=>request<{id:number;prenatal_service_status:PrenatalStatus;is_active:boolean}>("/hospitals/"+id,"PATCH",values);
export const listProductsApi=(params:{category?:string;q?:string;page:number},signal?:AbortSignal)=>request<ProductListDTO>("/shop/products"+qs(params),"GET",undefined,signal);
export const updateProductVisibleApi=(id:number,visible:boolean)=>request<{id:number;visible:boolean}>("/shop/products/"+id,"PATCH",{visible});
export const listOrdersApi=(params:{status?:string;q?:string;page:number},signal?:AbortSignal)=>request<OrderListDTO>("/shop/orders"+qs(params),"GET",undefined,signal);
export const advanceOrderApi=(id:number)=>request<{id:number;status:OrderStatus}>("/shop/orders/"+id+"/advance","POST");
export const listReportsApi=(reason:string,signal?:AbortSignal)=>request<ReportListDTO>("/reports"+qs({reason}),"GET",undefined,signal);
export const handleReportApi=(postId:number,action:ReportAction,reason:string)=>request<{post_id:number;handled:number;post_status:string}>("/reports/posts/"+postId,"POST",{action,reason});
export const listBlockedPostsApi=(signal?:AbortSignal)=>request<ReportListDTO>("/reports/blocked","GET",undefined,signal);
export const unblockPostApi=(postId:number,reason:string)=>request<{post_id:number;post_status:string;reverted:number}>("/reports/posts/"+postId+"/unblock","POST",{reason});
export const createAdminApi=(values:{username:string;name:string;password:string;role:AdminRole})=>request<AdminAccountDTO>("/admins","POST",values);
