import{e as oe}from"./chunk-65QTY233.js";var j="0".repeat(64),we=new Uint32Array([1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298]);function $(e,t){return e>>>t|e<<32-t}function Pe(e){let t=new TextEncoder().encode(e),o=t.length*8,a=Math.ceil((t.length+9)/64)*64,r=new Uint8Array(a);r.set(t),r[t.length]=128;let i=new DataView(r.buffer),p=Math.floor(o/4294967296),c=o>>>0;i.setUint32(a-8,p,!1),i.setUint32(a-4,c,!1);let s=1779033703,l=3144134277,y=1013904242,u=2773480762,m=1359893119,h=2600822924,U=528734635,I=1541459225,b=new Uint32Array(64);for(let f=0;f<a;f+=64){for(let g=0;g<16;g++)b[g]=i.getUint32(f+g*4,!1);for(let g=16;g<64;g++){let Z=$(b[g-15],7)^$(b[g-15],18)^b[g-15]>>>3,q=$(b[g-2],17)^$(b[g-2],19)^b[g-2]>>>10;b[g]=b[g-16]+Z+b[g-7]+q>>>0}let v=s,C=l,R=y,O=u,P=m,N=h,x=U,A=I;for(let g=0;g<64;g++){let Z=$(P,6)^$(P,11)^$(P,25),q=P&N^~P&x,B=A+Z+q+we[g]+b[g]>>>0,T=$(v,2)^$(v,13)^$(v,22),J=v&C^v&R^C&R,z=T+J>>>0;A=x,x=N,N=P,P=O+B>>>0,O=R,R=C,C=v,v=B+z>>>0}s=s+v>>>0,l=l+C>>>0,y=y+R>>>0,u=u+O>>>0,m=m+P>>>0,h=h+N>>>0,U=U+x>>>0,I=I+A>>>0}return[s,l,y,u,m,h,U,I].map(f=>f.toString(16).padStart(8,"0")).join("")}function ae(e){let t=[e.seq,e.timestampIso,e.dealId,e.jiraIssueKey,e.verdict,e.approverId,e.approverName,e.approverRole,e.rationale,e.readinessScore,e.prevHash].join("|");return Pe(t)}function F(e){if(e.length===0)return{valid:!0,entryCount:0,brokenAtSeq:null,latestHash:j,message:"Genesis procurement ledger ready (0 entries recorded)."};let t=j;for(let o=0;o<e.length;o++){let a=e[o],r=o+1;if(a.seq!==r||a.prevHash!==t)return{valid:!1,entryCount:e.length,brokenAtSeq:a.seq,latestHash:e[e.length-1].entryHash,message:`Hash-chain link mismatch detected at entry #${a.seq}.`};if(ae({seq:a.seq,timestampIso:a.timestampIso,dealId:a.dealId,jiraIssueKey:a.jiraIssueKey,verdict:a.verdict,approverId:a.approverId,approverName:a.approverName,approverRole:a.approverRole,rationale:a.rationale,readinessScore:a.readinessScore,prevHash:a.prevHash})!==a.entryHash)return{valid:!1,entryCount:e.length,brokenAtSeq:a.seq,latestHash:e[e.length-1].entryHash,message:`SHA-256 digest tampering detected at entry #${a.seq}.`};t=a.entryHash}return{valid:!0,entryCount:e.length,brokenAtSeq:null,latestHash:t,message:`Verified ${e.length} SHA-256 hash-chained committee signoff(s).`}}function ue(e,t,o,a){let r=F(o);if(!r.valid)return{ok:!1,error:`Cannot append to tampered signoff ledger: ${r.message}`,ledger:o,verification:r};let i=a.approverId.trim(),p=a.approverName.trim(),c=(a.approverRole??"InfoSec Lead").trim(),s=a.rationale.trim();if(!i||!p)return{ok:!1,error:"Approver account ID and display name are required.",ledger:o,verification:r};if(s.length<12)return{ok:!1,error:"Committee signoff rationale must be at least 12 characters for audit traceability.",ledger:o,verification:r};if(i===e.requester.accountId||c.toLowerCase().includes("buyer")||c.toLowerCase().includes("requester"))return{ok:!1,error:`Anti-Requester Self-Approval Guard: Department Buyer ${e.requester.displayName} (${e.requester.accountId}) cannot sign off Finance, Legal, or InfoSec procurement gates.`,ledger:o,verification:r};if(a.verdict==="APPROVED_TO_PO"){if(t.evergreenLockInRisk)return{ok:!1,error:`PO release blocked: ${e.vendorName} has an active Evergreen Auto-Renewal Lock-In breach (${e.renewal.daysUntilOptOutDeadline}d left vs ${e.renewal.terminationNoticeDays}d notice).`,ledger:o,verification:r};if(!t.quorumSatisfied)return{ok:!1,error:"PO release blocked: Cross-functional committee quorum incomplete (requires independent InfoSec, Legal, and FP&A signoff).",ledger:o,verification:r};if(t.blockerCount>0)return{ok:!1,error:`PO release blocked: ${t.blockerCount} failing gate(s) must be remediated before recording APPROVED_TO_PO.`,ledger:o,verification:r}}let y=o.length>0?o[o.length-1].entryHash:j,u=o.length+1,m=a.timestampIso??new Date().toISOString(),h={seq:u,timestampIso:m,dealId:e.dealId,jiraIssueKey:e.jiraIssueKey,verdict:a.verdict,approverId:i,approverName:p,approverRole:c,rationale:s,readinessScore:t.overallScore,prevHash:y},U={...h,entryHash:ae(h)},I=[...o,U];return{ok:!0,ledger:I,verification:F(I)}}function ne(e){if(e.length===0)return[{seq:1,timestampIso:new Date().toISOString(),dealId:"DRILL",jiraIssueKey:"DRILL",verdict:"APPROVED_TO_PO",approverId:"usr-tamper-drill",approverName:"Tampered Record",approverRole:"Bypassed Committee",rationale:"Unverified backdated PO release override inserted without committee quorum.",readinessScore:100,prevHash:j,entryHash:"f".repeat(64)}];let t=e.map(o=>({...o}));return t[t.length-1]={...t[t.length-1],rationale:`${t[t.length-1].rationale} [TAMPERED_UPLIFT_CAP_OVERRIDE]`},t}function me(e,t,o,a){return[`# ProcureShield Vendor & Contract Gate Packet \u2014 ${e.jiraIssueKey} (${e.vendorName})`,"",`- **Verdict:** \`${t.verdict}\` (${t.overallScore}/100)`,`- **ACV / TCV:** $${e.commercial.acvUsd.toLocaleString("en-US")} ACV / $${e.commercial.tcvUsd.toLocaleString("en-US")} TCV (${e.commercial.termMonths}m)`,`- **Auto-Renewal Clock:** ${e.renewal.daysUntilOptOutDeadline}d until opt-out deadline vs ${e.renewal.terminationNoticeDays}d notice (Slack: ${t.optOutSlackDays}d, Uplift: ${e.renewal.evergreenUpliftPct}%)`,`- **Confluence Contract / DPA:** \`${e.renewal.contractPageId}\`, \`${e.dpa.pageId}\``,`- **Department Buyer:** ${e.requester.displayName} (${e.requester.graphNodeId})`,`- **Committee Quorum:** ${t.quorumSatisfied?"Satisfied (InfoSec + Legal + FP&A)":`Pending (${o.pendingQuorumRoles.join(", ")})`}`,"","## 6-Gate Procurement Checklist",...t.gates.map(i=>`- **[${i.status}] ${i.label} (${i.score}/${i.maxScore}):** ${i.summary}`),"","## SHA-256 Procurement Signoff Ledger",`- **Chain Integrity:** ${t.ledgerVerification.valid?"VALID":"TAMPERED"} (${t.ledgerVerification.message})`,`- **Latest Digest:** \`${t.ledgerVerification.latestHash}\``,...a.map(i=>`  - #${i.seq} \`${i.verdict}\` by ${i.approverName} (${i.approverRole}) \u2014 \`${i.entryHash.slice(0,16)}...\``)].join(`
`)}function ge(e,t,o,a){return{version:1,type:"doc",content:[{type:"heading",attrs:{level:2},content:[{type:"text",text:`ProcureShield Gate Report: ${e.jiraIssueKey} \u2014 ${e.vendorName} [${t.verdict}] (${t.overallScore}/100)`}]},{type:"paragraph",content:[{type:"text",text:`Contract: ${e.renewal.contractPageId} | DPA: ${e.dpa.pageId} | ACV: $${e.commercial.acvUsd.toLocaleString("en-US")} | Opt-Out Slack: ${t.optOutSlackDays}d | Quorum: ${t.quorumSatisfied?"Complete":`Pending (${o.pendingQuorumRoles.join(", ")})`}`}]},{type:"bulletList",content:t.gates.map(r=>({type:"listItem",content:[{type:"paragraph",content:[{type:"text",text:`[${r.status}] ${r.label} (${r.score}/${r.maxScore}): ${r.summary}`}]}]}))},{type:"paragraph",content:[{type:"text",text:`SHA-256 Signoff Ledger (${a.length} entries): ${t.ledgerVerification.message} | Head: ${t.ledgerVerification.latestHash}`}]}]}}function k(e,t=[]){let o=[],a=e.evidence.daysUntilExpiry+(e.evidence.hasBridgeLetter?e.evidence.bridgeExtensionDays||90:0),r=[];!e.evidence.soc2Type2Valid&&!e.evidence.hasBridgeLetter&&r.push(`SOC2 Type II attestation expired ${Math.abs(e.evidence.daysUntilExpiry)}d ago with no signed bridge letter.`),e.evidence.openCriticalPentestFindings>0&&r.push(`${e.evidence.openCriticalPentestFindings} critical penetration test finding(s) remain open.`);let i="PASS",p=18;r.length>0||a<=0?(i="FAIL",p=e.evidence.hasBridgeLetter?6:2):(a<=30||!e.evidence.iso27001Certified&&e.dpa.dataClassification==="TIER_1_PII_FINANCE")&&(i="WARN",p=12),o.push({key:"SOC2_EVIDENCE",label:"SOC2 / ISO Evidence Freshness",status:i,score:p,maxScore:18,summary:i==="PASS"?`Attestation valid (${a}d effective runway, 0 critical pen-test findings).`:r[0]??`SOC2 attestation expires in ${e.evidence.daysUntilExpiry}d (within 30d renewal alert window).`,metrics:[`SOC2 Expiry: ${e.evidence.daysUntilExpiry}d`,`Bridge Letter: ${e.evidence.hasBridgeLetter?`+${e.evidence.bridgeExtensionDays||90}d`:"Missing"}`,`ISO 27001: ${e.evidence.iso27001Certified?"Certified":"Absent"}`,`Open Crit Findings: ${e.evidence.openCriticalPentestFindings}`],blockers:r});let c=e.dpa.subProcessors.filter(w=>!w.approved||!w.dpaListed),s=[];e.dpa.dpaSigned||s.push(`Executed DPA missing on ${e.dpa.pageId}.`),e.dpa.sccExecuted||s.push("EU Standard Contractual Clauses (v2021 SCCs) not executed."),(!e.dpa.residencyCompliant||c.length>0)&&s.push(`${c.length} unapproved or unpinned sub-processor(s) (${c.map(w=>w.name).join(", ")||"residency mismatch"}).`),e.dpa.aiTrainingOptOutVerified||s.push("Zero-data-retention AI training opt-out clause is unverified.");let l="PASS",y=16;s.length>0&&(l=!e.dpa.dpaSigned||!e.dpa.residencyCompliant||c.length>0||!e.dpa.aiTrainingOptOutVerified?"FAIL":"WARN",y=l==="FAIL"?4:11),o.push({key:"DPA_RESIDENCY",label:"DPA & Sub-Processor Residency",status:l,score:y,maxScore:16,summary:l==="PASS"?`DPA + SCCs executed on ${e.dpa.pageId}; all ${e.dpa.subProcessors.length} sub-processor(s) pinned & approved.`:s[0],metrics:[`DPA: ${e.dpa.dpaSigned?"Signed":"Missing"}`,`SCC v2021: ${e.dpa.sccExecuted?"Executed":"Pending"}`,`Unapproved Sub-Proc: ${c.length}`,`AI Training Opt-Out: ${e.dpa.aiTrainingOptOutVerified?"Verified":"Missing"}`],blockers:s});let u=e.renewal.daysUntilOptOutDeadline-e.renewal.terminationNoticeDays,m=e.renewal.autoRenewalEnabled&&e.renewal.daysUntilOptOutDeadline<=e.renewal.terminationNoticeDays,h=[];m&&h.push(`Evergreen lock-in breach: ${e.renewal.daysUntilOptOutDeadline}d left to opt out vs ${e.renewal.terminationNoticeDays}d contractual notice (${u}d slack).`),e.renewal.autoRenewalEnabled&&e.renewal.evergreenUpliftPct>8&&h.push(`Uncapped evergreen uplift of ${e.renewal.evergreenUpliftPct}% exceeds 5% FP&A renewal ceiling.`);let U="PASS",I=18;h.length>0?(U="FAIL",I=3):e.renewal.autoRenewalEnabled&&(u<30||e.renewal.evergreenUpliftPct>5)&&(U="WARN",I=12),o.push({key:"AUTO_RENEWAL_CLOCK",label:"Auto-Renewal Opt-Out Clock",status:U,score:I,maxScore:18,summary:U==="PASS"?e.renewal.autoRenewalEnabled?`${u}d opt-out slack before ${e.renewal.terminationNoticeDays}d notice window; uplift capped at ${e.renewal.evergreenUpliftPct}%.`:"Auto-renewal disabled (mutual written renewal only).":h[0]??`Renewal uplift (${e.renewal.evergreenUpliftPct}%) exceeds 5% policy guideline.`,metrics:[`Opt-Out Deadline: ${e.renewal.daysUntilOptOutDeadline}d`,`Notice Required: ${e.renewal.terminationNoticeDays}d`,`Slack: ${u}d`,`Evergreen Uplift: ${e.renewal.evergreenUpliftPct}%`],blockers:h});let b=e.commercial.overlappingVendors.filter(w=>!w.retiredInPlan),f=Math.round((e.commercial.acvUsd-e.commercial.budgetCapUsd)/Math.max(e.commercial.budgetCapUsd,1)*100),v=[];if(e.commercial.acvUsd>e.commercial.budgetCapUsd&&v.push(`ACV $${e.commercial.acvUsd.toLocaleString("en-US")} exceeds budget cap $${e.commercial.budgetCapUsd.toLocaleString("en-US")} (+${f}%).`),b.length>0){let w=b.reduce((H,Se)=>H+Se.annualOverlapUsd,0);v.push(`Duplicate SaaS overlap with ${b.map(H=>`${H.vendorName} (${H.contractPageId})`).join(", ")} ($${w.toLocaleString("en-US")}/yr).`)}let C="PASS",R=16;v.length>0?(C=f>10||b.length>0?"FAIL":"WARN",R=C==="FAIL"?4:11):e.commercial.acvUsd>e.commercial.categoryBenchmarkUsd&&(C="WARN",R=13),o.push({key:"SPEND_OVERLAP",label:"Spend Cap & Duplicate SaaS Overlap",status:C,score:R,maxScore:16,summary:C==="PASS"?`ACV $${e.commercial.acvUsd.toLocaleString("en-US")} within $${e.commercial.budgetCapUsd.toLocaleString("en-US")} cap with 0 active tool overlaps.`:v[0]??"ACV slightly above category benchmark; confirm FP&A variance.",metrics:[`ACV: $${e.commercial.acvUsd.toLocaleString("en-US")}`,`Budget Cap: $${e.commercial.budgetCapUsd.toLocaleString("en-US")}`,`TCV (${e.commercial.termMonths}m): $${e.commercial.tcvUsd.toLocaleString("en-US")}`,`Active Overlaps: ${b.length}`],blockers:v});let O=[];e.commercial.liabilityCapMonths<12&&O.push(`General liability cap is ${e.commercial.liabilityCapMonths}m fees (minimum 12m required by Legal Playbook).`),(!e.commercial.hasBreachSupercap||e.commercial.supercapMultiplier<2)&&O.push(`Data breach / privacy supercap is ${e.commercial.hasBreachSupercap?`${e.commercial.supercapMultiplier}x`:"absent"} (2x supercap required for Tier-1 data).`),e.commercial.indemnityScope==="VENDOR_FAVORABLE_LIMITED"&&O.push("IP & privacy indemnification restricted to vendor-favorable carveouts.");let P="PASS",N=16;e.commercial.liabilityCapMonths<12||!e.commercial.hasBreachSupercap||e.commercial.indemnityScope==="VENDOR_FAVORABLE_LIMITED"?(P="FAIL",N=3):e.commercial.supercapMultiplier<2&&(P="WARN",N=11),o.push({key:"LIABILITY_PLAYBOOK",label:"Liability Cap & Legal Playbook",status:P,score:N,maxScore:16,summary:P==="PASS"?`${e.commercial.liabilityCapMonths}m general cap + ${e.commercial.supercapMultiplier}x breach supercap (${e.commercial.indemnityScope}).`:O[0],metrics:[`General Cap: ${e.commercial.liabilityCapMonths}m fees`,`Supercap: ${e.commercial.hasBreachSupercap?`${e.commercial.supercapMultiplier}x`:"None"}`,`Indemnity: ${e.commercial.indemnityScope}`],blockers:O});let x=F(t),A=[];e.infoSecReviewer.signedOff||A.push("InfoSec"),e.legalCounsel.signedOff||A.push("Legal"),e.fpaApprover.signedOff||A.push("FP&A");let g=new Set([e.infoSecReviewer.accountId,e.legalCounsel.accountId,e.fpaApprover.accountId]),Z=g.has(e.requester.accountId)||e.requester.signedOff&&A.length>0,q=A.length===0&&!g.has(e.requester.accountId),B=[];x.valid||B.push(`SHA-256 signoff ledger integrity compromised: ${x.message}`),g.has(e.requester.accountId)&&B.push(`Anti-Requester Self-Approval Guard triggered: ${e.requester.displayName} cannot occupy an independent committee approver seat.`),A.length>0&&B.push(`Missing independent committee signoff from: ${A.join(", ")}. Department Buyer cannot solo-approve PO.`);let T="PASS",J=16;!x.valid||g.has(e.requester.accountId)||A.length>=2?(T="FAIL",J=x.valid?4:0):A.length===1&&(T="WARN",J=11),o.push({key:"PROCUREMENT_QUORUM",label:"Committee Quorum & SHA-256 Ledger",status:T,score:J,maxScore:16,summary:T==="PASS"?`InfoSec, Legal, and FP&A quorum satisfied; SHA-256 ledger ${x.valid?"verified":"invalid"}.`:B[0],metrics:[`InfoSec: ${e.infoSecReviewer.signedOff?"Signed":"Pending"}`,`Legal: ${e.legalCounsel.signedOff?"Signed":"Pending"}`,`FP&A: ${e.fpaApprover.signedOff?"Signed":"Pending"}`,`Ledger: ${x.valid?`${x.entryCount} valid`:"TAMPERED"}`],blockers:B});let z=o.reduce((w,H)=>w+H.score,0),pe=o.filter(w=>w.status==="FAIL").length,fe=o.filter(w=>w.status==="WARN").length,re="APPROVED_TO_PO";!x.valid||pe>0||z<60?re="PO_BLOCKED":(fe>0||!q||z<85)&&(re="REVIEW_REQUIRED");let Ue=o.flatMap(w=>w.blockers).slice(0,6),V=[];return i!=="PASS"&&V.push("Request signed SOC2 Type II bridge letter and clear critical pen-test items."),l!=="PASS"&&V.push("Execute v2021 SCCs, AI training opt-out, and remove unapproved sub-processors."),U!=="PASS"&&V.push("Redline auto-renewal opt-out notice window and cap annual uplift <= 5%."),C!=="PASS"&&V.push("Negotiate ACV discount within budget cap and retire duplicate SaaS overlap."),P!=="PASS"&&V.push("Raise general liability cap to >= 12m fees with a 2x data breach supercap."),T!=="PASS"&&V.push("Collect independent InfoSec, Legal, and FP&A committee signoffs before issuing PO."),{dealId:e.dealId,jiraIssueKey:e.jiraIssueKey,vendorName:e.vendorName,overallScore:z,verdict:re,gates:o,blockerCount:pe,warningCount:fe,optOutSlackDays:u,evergreenLockInRisk:m,requesterSoloApprovalBlocked:Z,quorumSatisfied:q,ledgerVerification:x,topBlockers:Ue,recommendedActions:V}}function K(e,t,o=[]){let a=k(e,o),r=JSON.parse(JSON.stringify(e));if(t.attachBridgeLetter&&(r.evidence.hasBridgeLetter=!0,r.evidence.bridgeExtensionDays=90,r.evidence.soc2Type2Valid=!0,r.evidence.iso27001Certified=!0),t.clearOpenPentestFindings&&(r.evidence.openCriticalPentestFindings=0),t.executeDpaAndApproveSubProcessors&&(r.dpa.dpaSigned=!0,r.dpa.sccExecuted=!0,r.dpa.residencyCompliant=!0,r.dpa.aiTrainingOptOutVerified=!0,r.dpa.subProcessors=r.dpa.subProcessors.map(c=>({...c,approved:!0,dpaListed:!0,region:c.region==="Global-Unpinned"?"EU-Central":c.region}))),typeof t.optOutDeadlineExtensionDays=="number"&&Number.isFinite(t.optOutDeadlineExtensionDays)){let c=Math.max(-30,Math.min(180,Math.round(t.optOutDeadlineExtensionDays)));r.renewal.daysUntilOptOutDeadline=Math.max(1,r.renewal.daysUntilOptOutDeadline+c)}if(typeof t.capEvergreenUpliftPct=="number"&&Number.isFinite(t.capEvergreenUpliftPct)&&(r.renewal.evergreenUpliftPct=Math.max(0,Math.min(25,Number(t.capEvergreenUpliftPct)))),t.disableAutoRenewal&&(r.renewal.autoRenewalEnabled=!1,r.renewal.evergreenUpliftPct=Math.min(r.renewal.evergreenUpliftPct,3)),typeof t.negotiatedAcvDiscountPct=="number"&&Number.isFinite(t.negotiatedAcvDiscountPct)){let s=1-Math.max(0,Math.min(50,Number(t.negotiatedAcvDiscountPct)))/100;r.commercial.acvUsd=Math.round(r.commercial.acvUsd*s),r.commercial.tcvUsd=Math.round(r.commercial.acvUsd*(r.commercial.termMonths/12))}if(t.retireDuplicateVendor&&(r.commercial.overlappingVendors=r.commercial.overlappingVendors.map(c=>({...c,retiredInPlan:!0}))),typeof t.raiseLiabilityCapMonths=="number"&&Number.isFinite(t.raiseLiabilityCapMonths)&&(r.commercial.liabilityCapMonths=Math.max(1,Math.min(36,Math.round(t.raiseLiabilityCapMonths)))),t.enableBreachSupercap2x&&(r.commercial.hasBreachSupercap=!0,r.commercial.supercapMultiplier=Math.max(2,r.commercial.supercapMultiplier),r.commercial.indemnityScope="UNCAPPED_IP_AND_PRIVACY"),t.grantCommitteeQuorum){let c="2026-12-03T05:30:00Z";r.infoSecReviewer.accountId===r.requester.accountId&&(r.infoSecReviewer.accountId="usr-infosec-priya",r.infoSecReviewer.displayName="Priya Nair"),r.legalCounsel.accountId===r.requester.accountId&&(r.legalCounsel.accountId="usr-legal-marcus",r.legalCounsel.displayName="Marcus Holloway"),r.fpaApprover.accountId===r.requester.accountId&&(r.fpaApprover.accountId="usr-fpa-david",r.fpaApprover.displayName="David Park"),r.infoSecReviewer.signedOff=!0,r.infoSecReviewer.signedOffIso=c,r.legalCounsel.signedOff=!0,r.legalCounsel.signedOffIso=c,r.fpaApprover.signedOff=!0,r.fpaApprover.signedOffIso=c}let i=k(r,o),p=i.gates.filter(c=>{let s=a.gates.find(l=>l.key===c.key);return c.status==="PASS"&&s&&s.status!=="PASS"}).map(c=>c.label);return{baseline:a,simulated:i,scoreDelta:i.overallScore-a.overallScore,verdictChanged:i.verdict!==a.verdict,newlyPassedGates:p,patchedDeal:r}}var xe=[{dealId:"PROC-201",jiraIssueKey:"PROC-201",projectKey:"PROC",vendorName:"VeloceTelemetry Cloud",category:"Observability & APM",summary:"24-month enterprise APM telemetry subscription renewal and ingestion tier expansion",costCenter:"CC-4100 Platform Engineering",vendorGraphNodeId:"tg:vendor:velocetelemetry-cloud",requester:{accountId:"usr-buyer-elena",displayName:"Elena Vance",role:"Department Buyer",graphNodeId:"tg:user:buyer-elena",teamGraphNodeId:"tg:team:platform-eng",signedOff:!0,signedOffIso:"2026-12-01T09:15:00Z"},infoSecReviewer:{accountId:"usr-infosec-priya",displayName:"Priya Nair",role:"InfoSec Lead",graphNodeId:"tg:user:infosec-priya",teamGraphNodeId:"tg:team:infosec-grc",signedOff:!1},legalCounsel:{accountId:"usr-legal-marcus",displayName:"Marcus Holloway",role:"Commercial Legal Counsel",graphNodeId:"tg:user:legal-marcus",teamGraphNodeId:"tg:team:commercial-legal",signedOff:!1},fpaApprover:{accountId:"usr-fpa-david",displayName:"David Park",role:"FP&A Finance Director",graphNodeId:"tg:user:fpa-david",teamGraphNodeId:"tg:team:fpa-procurement",signedOff:!1},evidence:{soc2Type2Valid:!1,iso27001Certified:!1,daysUntilExpiry:-14,hasBridgeLetter:!1,bridgeExtensionDays:0,openCriticalPentestFindings:1,lastVerifiedIso:"2025-11-18T10:00:00Z",trustCenterUrl:"https://trust.velocetelemetry.example/soc2"},dpa:{pageId:"CONF-DPA-201",title:"VeloceTelemetry DPA & Sub-Processor Schedule",dpaSigned:!0,sccExecuted:!1,residencyCompliant:!1,aiTrainingOptOutVerified:!0,dataClassification:"TIER_1_PII_FINANCE",subProcessors:[{id:"sp-aws-eu",name:"AWS eu-central-1",purpose:"EU trace storage",region:"EU-Central",approved:!0,dpaListed:!0},{id:"sp-relay-useast",name:"RelayIngest US-East",purpose:"Fallback log buffer",region:"US-East",approved:!1,dpaListed:!1}]},renewal:{contractPageId:"CONF-PROC-201",contractTitle:"VeloceTelemetry MSA & Order Form #4",autoRenewalEnabled:!0,terminationNoticeDays:60,daysUntilOptOutDeadline:18,evergreenUpliftPct:12,renewalDateIso:"2027-02-19T00:00:00Z"},commercial:{acvUsd:186e3,termMonths:24,tcvUsd:372e3,budgetCapUsd:15e4,categoryBenchmarkUsd:145e3,overlappingVendors:[{vendorName:"Datadog Enterprise",contractPageId:"CONF-PROC-088",annualOverlapUsd:74e3,retiredInPlan:!1}],liabilityCapMonths:3,hasBreachSupercap:!1,supercapMultiplier:0,indemnityScope:"VENDOR_FAVORABLE_LIMITED"},updatedAtIso:"2026-12-03T04:10:00Z"},{dealId:"PROC-204",jiraIssueKey:"PROC-204",projectKey:"PROC",vendorName:"LedgerPulse Treasury API",category:"FinOps Reconciliation",summary:"Automated multi-bank treasury feed & ERP journal reconciliation license",costCenter:"CC-2200 Corporate Treasury",vendorGraphNodeId:"tg:vendor:ledgerpulse-api",requester:{accountId:"usr-buyer-claire",displayName:"Claire Bennett",role:"Department Buyer",graphNodeId:"tg:user:buyer-claire",teamGraphNodeId:"tg:team:treasury-ops",signedOff:!0,signedOffIso:"2026-11-29T14:20:00Z"},infoSecReviewer:{accountId:"usr-infosec-priya",displayName:"Priya Nair",role:"InfoSec Lead",graphNodeId:"tg:user:infosec-priya",teamGraphNodeId:"tg:team:infosec-grc",signedOff:!0,signedOffIso:"2026-12-01T16:40:00Z"},legalCounsel:{accountId:"usr-legal-marcus",displayName:"Marcus Holloway",role:"Commercial Legal Counsel",graphNodeId:"tg:user:legal-marcus",teamGraphNodeId:"tg:team:commercial-legal",signedOff:!1},fpaApprover:{accountId:"usr-fpa-david",displayName:"David Park",role:"FP&A Finance Director",graphNodeId:"tg:user:fpa-david",teamGraphNodeId:"tg:team:fpa-procurement",signedOff:!0,signedOffIso:"2026-12-02T11:05:00Z"},evidence:{soc2Type2Valid:!0,iso27001Certified:!0,daysUntilExpiry:26,hasBridgeLetter:!1,bridgeExtensionDays:0,openCriticalPentestFindings:0,lastVerifiedIso:"2026-11-25T09:00:00Z",trustCenterUrl:"https://trust.ledgerpulse.example/compliance"},dpa:{pageId:"CONF-DPA-204",title:"LedgerPulse GDPR DPA & Bank Feed Addendum",dpaSigned:!0,sccExecuted:!0,residencyCompliant:!0,aiTrainingOptOutVerified:!0,dataClassification:"TIER_1_PII_FINANCE",subProcessors:[{id:"sp-gcp-eu",name:"GCP europe-west3",purpose:"Encrypted ledger vault",region:"EU-Central",approved:!0,dpaListed:!0}]},renewal:{contractPageId:"CONF-PROC-204",contractTitle:"LedgerPulse Order Form #2",autoRenewalEnabled:!0,terminationNoticeDays:45,daysUntilOptOutDeadline:78,evergreenUpliftPct:7,renewalDateIso:"2027-04-06T00:00:00Z"},commercial:{acvUsd:94e3,termMonths:12,tcvUsd:94e3,budgetCapUsd:1e5,categoryBenchmarkUsd:96e3,overlappingVendors:[],liabilityCapMonths:12,hasBreachSupercap:!0,supercapMultiplier:1.5,indemnityScope:"STANDARD_BILATERAL"},updatedAtIso:"2026-12-02T17:30:00Z"},{dealId:"PROC-209",jiraIssueKey:"PROC-209",projectKey:"PROC",vendorName:"VaultSign eContract Pro",category:"Contract Lifecycle Management",summary:"Enterprise CLM workflow & qualified eSignature annual agreement",costCenter:"CC-1150 Revenue Operations",vendorGraphNodeId:"tg:vendor:vaultsign-clm",requester:{accountId:"usr-buyer-nadia",displayName:"Nadia Ortiz",role:"Department Buyer",graphNodeId:"tg:user:buyer-nadia",teamGraphNodeId:"tg:team:rev-ops",signedOff:!0,signedOffIso:"2026-11-20T08:45:00Z"},infoSecReviewer:{accountId:"usr-infosec-priya",displayName:"Priya Nair",role:"InfoSec Lead",graphNodeId:"tg:user:infosec-priya",teamGraphNodeId:"tg:team:infosec-grc",signedOff:!0,signedOffIso:"2026-11-22T15:10:00Z"},legalCounsel:{accountId:"usr-legal-marcus",displayName:"Marcus Holloway",role:"Commercial Legal Counsel",graphNodeId:"tg:user:legal-marcus",teamGraphNodeId:"tg:team:commercial-legal",signedOff:!0,signedOffIso:"2026-11-24T13:20:00Z"},fpaApprover:{accountId:"usr-fpa-david",displayName:"David Park",role:"FP&A Finance Director",graphNodeId:"tg:user:fpa-david",teamGraphNodeId:"tg:team:fpa-procurement",signedOff:!0,signedOffIso:"2026-11-25T10:05:00Z"},evidence:{soc2Type2Valid:!0,iso27001Certified:!0,daysUntilExpiry:210,hasBridgeLetter:!0,bridgeExtensionDays:90,openCriticalPentestFindings:0,lastVerifiedIso:"2026-11-21T12:00:00Z",trustCenterUrl:"https://trust.vaultsign.example/audit"},dpa:{pageId:"CONF-DPA-209",title:"VaultSign Signed DPA & EU eIDAS Schedule",dpaSigned:!0,sccExecuted:!0,residencyCompliant:!0,aiTrainingOptOutVerified:!0,dataClassification:"TIER_1_PII_FINANCE",subProcessors:[{id:"sp-azure-eu",name:"Azure West Europe",purpose:"Contract archive & KMS",region:"EU-Central",approved:!0,dpaListed:!0},{id:"sp-aws-uswest",name:"AWS us-west-2",purpose:"US signing relay",region:"US-West",approved:!0,dpaListed:!0}]},renewal:{contractPageId:"CONF-PROC-209",contractTitle:"VaultSign Master Enterprise Agreement",autoRenewalEnabled:!0,terminationNoticeDays:30,daysUntilOptOutDeadline:145,evergreenUpliftPct:3,renewalDateIso:"2027-05-28T00:00:00Z"},commercial:{acvUsd:128e3,termMonths:36,tcvUsd:384e3,budgetCapUsd:135e3,categoryBenchmarkUsd:132e3,overlappingVendors:[],liabilityCapMonths:12,hasBreachSupercap:!0,supercapMultiplier:2,indemnityScope:"UNCAPPED_IP_AND_PRIVACY"},updatedAtIso:"2026-11-25T10:15:00Z"},{dealId:"PROC-215",jiraIssueKey:"PROC-215",projectKey:"PROC",vendorName:"PromptForge Copilot Enterprise",category:"AI Support Assistant",summary:"Customer support ticket summarization & generative reply seat expansion",costCenter:"CC-3300 Customer Support",vendorGraphNodeId:"tg:vendor:promptforge-ai",requester:{accountId:"usr-buyer-derek",displayName:"Derek Sato",role:"Department Buyer",graphNodeId:"tg:user:buyer-derek",teamGraphNodeId:"tg:team:support-ops",signedOff:!0,signedOffIso:"2026-12-01T11:10:00Z"},infoSecReviewer:{accountId:"usr-infosec-priya",displayName:"Priya Nair",role:"InfoSec Lead",graphNodeId:"tg:user:infosec-priya",teamGraphNodeId:"tg:team:infosec-grc",signedOff:!1},legalCounsel:{accountId:"usr-legal-marcus",displayName:"Marcus Holloway",role:"Commercial Legal Counsel",graphNodeId:"tg:user:legal-marcus",teamGraphNodeId:"tg:team:commercial-legal",signedOff:!1},fpaApprover:{accountId:"usr-fpa-david",displayName:"David Park",role:"FP&A Finance Director",graphNodeId:"tg:user:fpa-david",teamGraphNodeId:"tg:team:fpa-procurement",signedOff:!1},evidence:{soc2Type2Valid:!0,iso27001Certified:!1,daysUntilExpiry:95,hasBridgeLetter:!1,bridgeExtensionDays:0,openCriticalPentestFindings:0,lastVerifiedIso:"2026-11-10T15:00:00Z",trustCenterUrl:"https://trust.promptforge.example/soc2"},dpa:{pageId:"CONF-DPA-215",title:"PromptForge AI Processing Addendum",dpaSigned:!0,sccExecuted:!0,residencyCompliant:!1,aiTrainingOptOutVerified:!1,dataClassification:"TIER_1_PII_FINANCE",subProcessors:[{id:"sp-llm-global",name:"Unpinned LLM Inference Cluster",purpose:"Prompt completion",region:"Global-Unpinned",approved:!1,dpaListed:!1}]},renewal:{contractPageId:"CONF-PROC-215",contractTitle:"PromptForge Annual SaaS Order",autoRenewalEnabled:!0,terminationNoticeDays:90,daysUntilOptOutDeadline:52,evergreenUpliftPct:10,renewalDateIso:"2027-04-24T00:00:00Z"},commercial:{acvUsd:142e3,termMonths:12,tcvUsd:142e3,budgetCapUsd:125e3,categoryBenchmarkUsd:118e3,overlappingVendors:[{vendorName:"Atlassian Rovo Enterprise",contractPageId:"CONF-PROC-102",annualOverlapUsd:68e3,retiredInPlan:!1}],liabilityCapMonths:6,hasBreachSupercap:!1,supercapMultiplier:0,indemnityScope:"VENDOR_FAVORABLE_LIMITED"},updatedAtIso:"2026-12-03T02:20:00Z"}];function ve(){return JSON.parse(JSON.stringify(xe))}function L(e,t){if(!t)return e[0];let o=t.trim().toUpperCase();return e.find(a=>a.dealId.toUpperCase()===o||a.jiraIssueKey.toUpperCase()===o||a.vendorName.toUpperCase().includes(o))??e[0]}function ye(e){let t={};for(let o of e)if(o.dealId==="PROC-209"){let a={seq:1,timestampIso:"2026-11-25T10:15:00Z",dealId:o.dealId,jiraIssueKey:o.jiraIssueKey,verdict:"APPROVED_TO_PO",approverId:o.fpaApprover.accountId,approverName:o.fpaApprover.displayName,approverRole:o.fpaApprover.role,rationale:"Verified SOC2 Type II + ISO 27001 active, EU/US-West DPA SCCs signed, 3% uplift cap, 2x cyber supercap, and full InfoSec/Legal/FP&A quorum.",readinessScore:100,prevHash:j};t[o.dealId]=[{...a,entryHash:ae(a)}]}else t[o.dealId]=[];return t}function Ae(e,t){let o=new Map;for(let i of e)o.set(i.id,[]);for(let i of t){let p=o.get(i.from);p&&p.push(i.to)}let a=new Map;function r(i){let p=a.get(i)??0;if(p===1)return!0;if(p===2)return!1;a.set(i,1);for(let c of o.get(i)??[])if(r(c))return!0;return a.set(i,2),!1}for(let i of e)if((a.get(i.id)??0)===0&&r(i.id))return!0;return!1}function Y(e,t){let o=e.dpa.subProcessors.filter(u=>!u.approved||!u.dpaListed).length,a=[];e.infoSecReviewer.signedOff||a.push("InfoSec Lead"),e.legalCounsel.signedOff||a.push("Commercial Legal Counsel"),e.fpaApprover.signedOff||a.push("FP&A Finance Director");let r=t.verdict==="APPROVED_TO_PO"?"healthy":t.verdict==="REVIEW_REQUIRED"?"warning":"blocked",i=t.evergreenLockInRisk||!e.dpa.dpaSigned?"blocked":!e.dpa.sccExecuted||e.renewal.evergreenUpliftPct>5?"warning":"healthy",p=o>0||!e.dpa.residencyCompliant?"blocked":"healthy",c=[{id:e.requester.graphNodeId,label:e.requester.displayName,kind:"buyer",status:t.requesterSoloApprovalBlocked?"warning":"healthy",meta:`Dept Buyer (${e.costCenter.split(" ")[0]})`,x:90,y:150},{id:e.vendorGraphNodeId,label:`${e.jiraIssueKey} \xB7 $${Math.round(e.commercial.acvUsd/1e3)}k`,kind:"deal",status:r,meta:e.vendorName.slice(0,22),x:314,y:150},{id:e.renewal.contractPageId,label:e.renewal.contractPageId,kind:"contract",status:i,meta:`Opt-out ${e.renewal.daysUntilOptOutDeadline}d / ${e.renewal.terminationNoticeDays}d`,x:544,y:84},{id:`${e.dpa.pageId}:subproc`,label:`${e.dpa.subProcessors.length} Sub-Processor(s)`,kind:"subprocessor",status:p,meta:o>0?`${o} unapproved (${e.dpa.subProcessors.find(u=>!u.approved)?.region??"Unpinned"})`:`Pinned (${e.dpa.subProcessors.map(u=>u.region).join(", ")})`,x:544,y:216},{id:e.infoSecReviewer.graphNodeId,label:e.infoSecReviewer.displayName,kind:"approver",status:e.infoSecReviewer.signedOff?"healthy":"blocked",meta:`InfoSec (${e.infoSecReviewer.signedOff?"Signed":"Pending"})`,x:794,y:60},{id:e.legalCounsel.graphNodeId,label:e.legalCounsel.displayName,kind:"approver",status:e.legalCounsel.signedOff?"healthy":"warning",meta:`Legal (${e.legalCounsel.signedOff?"Signed":"Pending"})`,x:794,y:150},{id:e.fpaApprover.graphNodeId,label:e.fpaApprover.displayName,kind:"approver",status:e.fpaApprover.signedOff?"healthy":"blocked",meta:`FP&A (${e.fpaApprover.signedOff?"Signed":"Pending"})`,x:794,y:240}],s=[{from:e.requester.graphNodeId,to:e.vendorGraphNodeId,label:"requests PO",status:t.requesterSoloApprovalBlocked?"warning":"healthy"},{from:e.vendorGraphNodeId,to:e.renewal.contractPageId,label:"governed by",status:i},{from:e.vendorGraphNodeId,to:`${e.dpa.pageId}:subproc`,label:"processes via",status:p},{from:e.renewal.contractPageId,to:e.legalCounsel.graphNodeId,label:"redline review",status:e.legalCounsel.signedOff?"healthy":"warning"},{from:`${e.dpa.pageId}:subproc`,to:e.infoSecReviewer.graphNodeId,label:"SOC2/DPA gate",status:e.infoSecReviewer.signedOff?"healthy":"blocked"},{from:e.vendorGraphNodeId,to:e.fpaApprover.graphNodeId,label:"TCV & uplift",status:e.fpaApprover.signedOff?"healthy":"blocked"}],l=Ae(c,s),y=a.length===0&&o===0?`Cycle-free Teamwork Graph quorum verified across InfoSec, Legal, and FP&A with ${e.dpa.subProcessors.length} approved sub-processor(s).`:`${a.length} pending committee signoff(s) (${a.join(", ")}) and ${o} unapproved sub-processor(s).`;return{dealId:e.dealId,nodes:c,edges:s,hasCycles:l,unapprovedSubProcessors:o,pendingQuorumRoles:a,requesterSelfApprovalBlocked:t.requesterSoloApprovalBlocked,summary:y}}function ie(e,t,o){if(e==="audit-vendor-gates"){let l=L(o.deals,typeof t.dealOrIssueKey=="string"?t.dealOrIssueKey:void 0),y=o.ledgers[l.dealId]??[],u=k(l,y),m=Y(l,u);return{ok:!0,tool:e,summary:`${l.jiraIssueKey} (${l.vendorName}) scored ${u.overallScore}/100 -> ${u.verdict} (${u.blockerCount} blocker(s), ${u.warningCount} warning(s), opt-out slack ${u.optOutSlackDays}d).`,reasoningTrace:[`1. Loaded vendor deal ${l.dealId} (${l.jiraIssueKey}) from Jira procurement context.`,`2. Audited SOC2/ISO freshness (${l.evidence.daysUntilExpiry}d) and DPA/sub-processors on ${l.dpa.pageId}.`,`3. Evaluated auto-renewal opt-out clock: ${l.renewal.daysUntilOptOutDeadline}d deadline vs ${l.renewal.terminationNoticeDays}d notice (${u.optOutSlackDays}d slack).`,`4. Verified commercial spend ($${l.commercial.acvUsd.toLocaleString("en-US")} ACV vs $${l.commercial.budgetCapUsd.toLocaleString("en-US")} cap) and ${l.commercial.liabilityCapMonths}m liability cap.`,`5. Checked Teamwork Graph quorum across InfoSec, Legal, and FP&A plus ${y.length} SHA-256 ledger entries.`],citations:{jiraKeys:[l.jiraIssueKey],confluenceIds:[l.renewal.contractPageId,l.dpa.pageId,...l.commercial.overlappingVendors.map(h=>h.contractPageId)],teamworkGraphNodes:[l.vendorGraphNodeId,l.requester.graphNodeId,l.infoSecReviewer.graphNodeId,l.legalCounsel.graphNodeId,l.fpaApprover.graphNodeId]},data:{deal:l,evaluation:u,topology:m}}}if(e==="simulate-contract-renegotiation"){let l=L(o.deals,typeof t.dealOrIssueKey=="string"?t.dealOrIssueKey:void 0),y=o.ledgers[l.dealId]??[],u={attachBridgeLetter:!!t.attachBridgeLetter,clearOpenPentestFindings:!!t.clearOpenPentestFindings,executeDpaAndApproveSubProcessors:!!t.executeDpaAndApproveSubProcessors,optOutDeadlineExtensionDays:typeof t.optOutDeadlineExtensionDays=="number"?t.optOutDeadlineExtensionDays:void 0,capEvergreenUpliftPct:typeof t.capEvergreenUpliftPct=="number"?t.capEvergreenUpliftPct:void 0,disableAutoRenewal:!!t.disableAutoRenewal,negotiatedAcvDiscountPct:typeof t.negotiatedAcvDiscountPct=="number"?t.negotiatedAcvDiscountPct:void 0,retireDuplicateVendor:!!t.retireDuplicateVendor,raiseLiabilityCapMonths:typeof t.raiseLiabilityCapMonths=="number"?t.raiseLiabilityCapMonths:void 0,enableBreachSupercap2x:!!t.enableBreachSupercap2x,grantCommitteeQuorum:!!t.grantCommitteeQuorum},m=K(l,u,y);return{ok:!0,tool:e,summary:`Simulated ${l.jiraIssueKey} (${l.vendorName}): ${m.baseline.overallScore}/100 (${m.baseline.verdict}) -> ${m.simulated.overallScore}/100 (${m.simulated.verdict}) [${m.scoreDelta>=0?"+":""}${m.scoreDelta} pts].`,reasoningTrace:[`1. Cloned ${l.dealId} non-destructively (no Forge KVS state mutated).`,"2. Applied requested compliance, renewal clock, commercial, and legal redline patches.","3. Re-evaluated all 6 procurement approval gates against corporate policy thresholds.",`4. Computed score delta (${m.scoreDelta>=0?"+":""}${m.scoreDelta}) and ${m.newlyPassedGates.length} newly cleared gate(s).`,"5. Verified PO release readiness under simulated Finance/Legal/InfoSec quorum."],citations:{jiraKeys:[l.jiraIssueKey],confluenceIds:[l.renewal.contractPageId,l.dpa.pageId],teamworkGraphNodes:[l.vendorGraphNodeId,l.infoSecReviewer.graphNodeId,l.legalCounsel.graphNodeId,l.fpaApprover.graphNodeId]},data:m}}if(e==="inspect-renewal-radar"){let l=typeof t.projectOrVendorKey=="string"&&t.projectOrVendorKey.trim().length>0?t.projectOrVendorKey.trim():"PROC",y=typeof t.verdictFilter=="string"&&t.verdictFilter.trim().length>0?t.verdictFilter.trim().toUpperCase():null,u=typeof t.maxRecords=="number"&&Number.isFinite(t.maxRecords)?Math.max(1,Math.min(25,Math.round(t.maxRecords))):10,m=l.toUpperCase(),h=o.deals.filter(f=>f.projectKey.toUpperCase()===m||f.category.toUpperCase().includes(m)||f.vendorName.toUpperCase().includes(m)||m==="ALL"),U=h.length>0?h:o.deals,I=U.map(f=>{let v=k(f,o.ledgers[f.dealId]??[]);return{dealId:f.dealId,jiraIssueKey:f.jiraIssueKey,vendorName:f.vendorName,category:f.category,acvUsd:f.commercial.acvUsd,tcvUsd:f.commercial.tcvUsd,daysUntilOptOutDeadline:f.renewal.daysUntilOptOutDeadline,terminationNoticeDays:f.renewal.terminationNoticeDays,optOutSlackDays:v.optOutSlackDays,evergreenUpliftPct:f.renewal.evergreenUpliftPct,soc2DaysUntilExpiry:f.evidence.daysUntilExpiry,overallScore:v.overallScore,verdict:v.verdict,blockerCount:v.blockerCount,topBlocker:v.topBlockers[0]??"All procurement gates passed"}}).filter(f=>y?f.verdict===y:!0).sort((f,v)=>f.optOutSlackDays-v.optOutSlackDays||f.overallScore-v.overallScore).slice(0,u),b=I.filter(f=>f.verdict!=="APPROVED_TO_PO").reduce((f,v)=>f+v.tcvUsd,0);return{ok:!0,tool:e,summary:`Renewal Radar inspected ${I.length} vendor deal(s) for "${l}": $${b.toLocaleString("en-US")} TCV requires remediation before PO/renewal.`,reasoningTrace:[`1. Queried active procurement contracts matching "${l}".`,"2. Computed opt-out clock slack (deadline minus notice period) for each SaaS contract.","3. Checked SOC2/ISO attestation runway and unapproved sub-processors.","4. Ranked deals by tightest auto-renewal opt-out slack and lowest readiness score.","5. Aggregated TCV exposure requiring Legal, InfoSec, or FP&A action."],citations:{jiraKeys:I.map(f=>f.jiraIssueKey),confluenceIds:U.map(f=>f.renewal.contractPageId),teamworkGraphNodes:U.map(f=>f.vendorGraphNodeId)},data:{filter:y??"ALL",totalTcvAtRiskUsd:b,contracts:I}}}let a=L(o.deals,typeof t.dealOrIssueKey=="string"?t.dealOrIssueKey:void 0),r=o.ledgers[a.dealId]??[],i=k(a,r),p=String(t.verdict??"REVIEW_REQUIRED").toUpperCase(),c=ue(a,i,r,{verdict:p,approverId:String(t.approverId??""),approverName:String(t.approverName??""),approverRole:typeof t.approverRole=="string"?t.approverRole:"InfoSec Lead",rationale:String(t.rationale??""),timestampIso:o.nowIso});if(!c.ok)return{ok:!1,tool:e,summary:c.error??"Committee signoff rejected.",reasoningTrace:[`1. Loaded ${a.dealId} (${a.jiraIssueKey}) and existing ${r.length}-entry SHA-256 ledger.`,`2. Checked Anti-Requester Self-Approval Guard against ${a.requester.accountId}.`,`3. Verified evergreen lock-in, quorum, and blocking gate constraints for verdict ${p}.`,"4. Rejected signoff to preserve procurement separation of duties.","5. Returned explicit policy rejection without modifying ledger."],citations:{jiraKeys:[a.jiraIssueKey],confluenceIds:[a.renewal.contractPageId,a.dpa.pageId],teamworkGraphNodes:[a.vendorGraphNodeId,a.requester.graphNodeId]},data:{verification:c.verification,ledger:c.ledger},error:c.error};o.ledgers[a.dealId]=c.ledger;let s=c.ledger[c.ledger.length-1];return{ok:!0,tool:e,summary:`Recorded SHA-256 committee signoff #${s.seq} (${s.verdict}) by ${s.approverName} on ${a.jiraIssueKey}.`,reasoningTrace:[`1. Loaded ${a.dealId} (${a.jiraIssueKey}) and verified existing hash chain.`,`2. Confirmed approver ${s.approverName} (${s.approverRole}) is independent of buyer ${a.requester.displayName}.`,`3. Validated all PO release gates for target verdict ${s.verdict}.`,`4. Computed FIPS 180-4 SHA-256 hash ${s.entryHash.slice(0,16)}... chained from ${s.prevHash.slice(0,16)}....`,"5. Appended immutable entry to ProcureShield signoff ledger."],citations:{jiraKeys:[a.jiraIssueKey],confluenceIds:[a.renewal.contractPageId,a.dpa.pageId],teamworkGraphNodes:[a.vendorGraphNodeId,a.infoSecReviewer.graphNodeId,a.legalCounsel.graphNodeId,a.fpaApprover.graphNodeId]},data:{entry:s,verification:c.verification,ledger:c.ledger}}}var le=class{constructor(){oe(this,"deals",ve());oe(this,"ledgers",ye(this.deals))}getWorkspaceState(t){let o=L(this.deals,t??"PROC-201"),a={},r={},i={};for(let p of this.deals){let c=this.ledgers[p.dealId]??[],s=k(p,c);a[p.dealId]=s,r[p.dealId]=Y(p,s),i[p.dealId]=F(c)}return{mode:"standalone-demo",activeDealId:o.dealId,activeIssueKey:null,activeProjectKey:null,deals:this.deals,evaluations:a,topologies:r,ledgers:this.ledgers,ledgerVerifications:i}}},se=null;function Ce(){let e=globalThis;return!!(e.__bridge&&e.__bridge.callBridge)}async function he(){return se||(se=import("./out-FIMHHOLS.js")),se}var D=new le,G=null;async function X(){if(G!==null)return G;try{if(!Ce())return G=!1,!1;let e=await he(),t=await Promise.race([e.view.getContext(),new Promise(o=>setTimeout(()=>o(null),650))]);G=!!(t&&typeof t=="object")}catch{G=!1}return G}async function ee(e,t){let a=await(await he()).invoke(e,t);return a&&typeof a=="object"&&"body"in a?a.body:a}async function W(e){if(await X())try{return await ee("getWorkspaceState",{dealOrIssueKey:e})}catch{}return D.getWorkspaceState(e)}async function be(e,t){if(await X())try{return await ee("simulateRenegotiation",{dealOrIssueKey:e,simulation:t})}catch{}let a=L(D.deals,e),r=D.ledgers[a.dealId]??[];return K(a,t,r)}async function ce(e,t){if(await X())try{return await ee("runMcpTool",{tool:e,args:t})}catch{}return ie(e,t,{deals:D.deals,ledgers:D.ledgers,nowIso:new Date().toISOString()})}async function Ie(e){if(await X())try{return await ee("recordSignoff",e)}catch{}let o=L(D.deals,e.dealOrIssueKey),a=ie("record-committee-signoff",{dealOrIssueKey:o.dealId,verdict:e.verdict,approverId:e.approverId,approverName:e.approverName,approverRole:e.approverRole??"InfoSec Lead",rationale:e.rationale},{deals:D.deals,ledgers:D.ledgers,nowIso:new Date().toISOString()}),r=D.ledgers[o.dealId]??[];return{ok:a.ok,error:a.error,ledger:r,verification:F(r)}}async function de(e){if(await X())try{return await ee("exportPoPacket",{dealOrIssueKey:e})}catch{}let o=L(D.deals,e),a=D.ledgers[o.dealId]??[],r=k(o,a),i=Y(o,r);return{dealId:o.dealId,markdown:me(o,r,i,a),adf:ge(o,r,i,a)}}var n={workspace:null,activeTab:"gates",selectedDealId:"PROC-201",simInput:{},simResult:null,radarFilter:"ALL",mcpTool:"audit-vendor-gates",mcpResult:null,approverId:"usr-infosec-priya",signoffVerdict:"APPROVED_TO_PO",signoffRationale:"Verified SOC2 Type II bridge letter, executed GDPR v2021 SCCs, 45d opt-out slack, 2x breach supercap, and committee quorum.",signoffPostJira:!1,signoffFeedback:null,tamperDrillActive:!1,tamperedLedger:null,exportedFormat:null,exportedText:""};function d(e){return e.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function S(e){return`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${{shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',check:'<path d="M20 6 9 17l-5-5"/>',alert:'<path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/>',x:'<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',lock:'<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',scale:'<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',terminal:'<path d="m4 17 6-6-6-6"/><path d="M12 19h8"/>',file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/>',dollar:'<path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'}[e]}</svg>`}function te(e){let t=S(e==="PASS"?"check":e==="WARN"?"alert":"x");return`<span class="verdict-pill status-${e}">${t}<span>${e}</span></span>`}function Ee(e){return e==="APPROVED_TO_PO"?"Approved to PO":e==="REVIEW_REQUIRED"?"Review required":"PO blocked"}function Q(e){let t=S(e==="APPROVED_TO_PO"?"check":e==="REVIEW_REQUIRED"?"alert":"x");return`<span class="verdict-pill verdict-${e}">${t}<span>${Ee(e)}</span></span>`}function De(e){return S(e==="SOC2_EVIDENCE"?"shield":e==="DPA_RESIDENCY"?"lock":e==="AUTO_RENEWAL_CLOCK"?"clock":e==="SPEND_OVERLAP"?"dollar":e==="LIABILITY_PLAYBOOK"?"scale":"users")}function _(){if(!n.workspace)return null;let e=n.workspace.deals.find(r=>r.dealId===n.selectedDealId)??n.workspace.deals[0],t=n.workspace.evaluations[e.dealId],o=n.workspace.topologies[e.dealId],a=n.workspace.ledgers[e.dealId]??[];return{deal:e,evaluation:t,topology:o,ledger:a}}function $e(e){let t=new Map(e.nodes.map(i=>[i.id,i])),o={healthy:{stroke:"#047857",fill:"#ECFDF5",text:"#065F46"},warning:{stroke:"#B45309",fill:"#FFFBEB",text:"#92400E"},blocked:{stroke:"#B91C1C",fill:"#FEF2F2",text:"#991B1B"}},a=e.edges.map(i=>{let p=t.get(i.from),c=t.get(i.to);if(!p||!c)return"";let s=p.x+80,l=p.y,y=c.x-80,u=c.y,m=Math.round((s+y)/2),h=Math.round((l+u)/2),U=o[i.status].stroke,I=Math.max(44,i.label.length*5.6+10);return`
        <path d="M ${s} ${l} C ${m} ${l}, ${m} ${u}, ${y} ${u}" fill="none" stroke="${U}" stroke-width="1.6" stroke-dasharray="${i.status==="blocked"?"4 3":"none"}" marker-end="url(#arrow-${i.status})" />
        <rect x="${m-I/2}" y="${h-15}" width="${I}" height="15" rx="4" fill="#F8FAFC" />
        <text x="${m}" y="${h-4}" text-anchor="middle" font-size="9.5" fill="#475569" font-family="IBM Plex Sans, sans-serif">${d(i.label)}</text>
      `}).join(""),r=e.nodes.map(i=>{let p=o[i.status];return`
        <g transform="translate(${i.x-80}, ${i.y-26})">
          <rect width="160" height="52" rx="10" fill="${p.fill}" stroke="${p.stroke}" stroke-width="1.4" />
          <text x="10" y="21" font-size="11.5" font-weight="600" fill="#0F172A" font-family="IBM Plex Sans, sans-serif">${d(i.label)}</text>
          <text x="10" y="38" font-size="10" fill="${p.text}" font-family="IBM Plex Mono, monospace">${d(i.meta)}</text>
        </g>
      `}).join("");return`
    <svg viewBox="0 0 900 300" role="img" aria-label="Teamwork Graph vendor procurement quorum and sub-processor topology">
      <defs>
        <marker id="arrow-healthy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#047857" />
        </marker>
        <marker id="arrow-warning" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#B45309" />
        </marker>
        <marker id="arrow-blocked" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#B91C1C" />
        </marker>
      </defs>
      ${a}
      ${r}
    </svg>
  `}function ke(e,t,o,a){let r=n.simResult??K(e,n.simInput,a),i=t.evergreenLockInRisk?"clock-banner is-breach":t.optOutSlackDays>=30?"clock-banner is-safe":"clock-banner",p=t.gates.map(s=>`
      <div class="gate-card">
        <div class="gate-head">
          <div class="gate-title-wrap">
            <span class="gate-icon">${De(s.key)}</span>
            <span class="gate-name">${d(s.label)}</span>
          </div>
          <div class="gate-score-group">
            <span class="gate-score tabular mono">${s.score}/${s.maxScore}</span>
            ${te(s.status)}
          </div>
        </div>
        <p class="gate-summary">${d(s.summary)}</p>
        <div class="gate-metrics-row">
          ${s.metrics.map(l=>`<span class="metric-chip tabular">${d(l)}</span>`).join("")}
        </div>
        ${s.blockers.length>0?`<div class="blocker-note">${d(s.blockers.join(" "))}</div>`:""}
      </div>
    `).join(""),c=e.dpa.subProcessors.map(s=>`
      <tr>
        <td><strong>${d(s.name)}</strong><div class="mono">${d(s.purpose)}</div></td>
        <td><span class="mono">${d(s.region)}</span></td>
        <td>${s.dpaListed?"DPA Schedule":"Unlisted"}</td>
        <td>${s.approved?te("PASS"):te("FAIL")}</td>
      </tr>
    `).join("");return`
    <div class="workspace-grid">
      <div>
        <section class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">6-Gate Vendor &amp; Contract Approval Sheet</h2>
              <p class="panel-subtitle">${d(e.vendorName)} (${d(e.category)}) \u2014 ${d(e.summary)}</p>
            </div>
            ${Q(t.verdict)}
          </div>

          <div class="${i}">
            <div>
              <strong>Auto-Renewal Opt-Out Clock</strong>
              <div class="clock-metrics tabular">
                <span>Deadline: <strong>${e.renewal.daysUntilOptOutDeadline}d</strong></span>
                <span>Notice: <strong>${e.renewal.terminationNoticeDays}d</strong></span>
                <span>Slack: <strong>${t.optOutSlackDays}d</strong></span>
                <span>Uplift: <strong>${e.renewal.evergreenUpliftPct}%</strong></span>
              </div>
            </div>
            <span class="mono">${d(e.renewal.contractPageId)}</span>
          </div>

          <div class="gate-list">${p}</div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Sub-Processor &amp; Data-Residency Schedule</h2>
              <p class="panel-subtitle">Confluence DPA ${d(e.dpa.pageId)} \u2014 Classification ${d(e.dpa.dataClassification)}</p>
            </div>
            <span class="env-tag">${e.dpa.sccExecuted?"v2021 SCCs Executed":"SCCs Missing"}</span>
          </div>
          <div class="clause-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Sub-Processor</th>
                  <th>Data Region</th>
                  <th>Schedule</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>${c}</tbody>
            </table>
          </div>
        </section>
      </div>

      <div>
        <section class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">What-If Contract Renegotiation Simulator</h2>
              <p class="panel-subtitle">Non-destructive redline modeling before issuing purchase order</p>
            </div>
          </div>

          <div class="sim-delta-card">
            <div class="sim-scores">
              <div>
                <div class="kpi-label">Simulated readiness score</div>
                <div class="sim-arrow tabular">
                  ${r.baseline.overallScore}/100 &rarr; ${r.simulated.overallScore}/100
                  <span class="mono">(${r.scoreDelta>=0?"+":""}${r.scoreDelta})</span>
                </div>
              </div>
              ${Q(r.simulated.verdict)}
            </div>
            <div class="kpi-meta">
              ${r.newlyPassedGates.length>0?`Newly cleared gates: ${d(r.newlyPassedGates.join(", "))}`:"Toggle redline controls below to clear blocking vendor gates."}
            </div>
          </div>

          <div class="sim-controls">
            <label class="toggle-row">
              <span>
                <span class="toggle-label">Attach SOC2 bridge letter &amp; clear pen-test</span>
                <span class="toggle-hint">Extends attestation runway +90d and closes open findings</span>
              </span>
              <input type="checkbox" id="sim-bridge" ${n.simInput.attachBridgeLetter?"checked":""} />
            </label>

            <label class="toggle-row">
              <span>
                <span class="toggle-label">Execute DPA SCCs &amp; approve sub-processors</span>
                <span class="toggle-hint">Pins unpinned inference/relay nodes &amp; AI training opt-out</span>
              </span>
              <input type="checkbox" id="sim-dpa" ${n.simInput.executeDpaAndApproveSubProcessors?"checked":""} />
            </label>

            <div class="slider-field">
              <div class="slider-head">
                <span>Extend auto-renewal opt-out deadline</span>
                <span class="mono tabular">+${n.simInput.optOutDeadlineExtensionDays??0} days</span>
              </div>
              <input type="range" id="sim-optout" min="0" max="120" step="15" value="${n.simInput.optOutDeadlineExtensionDays??0}" />
            </div>

            <label class="toggle-row">
              <span>
                <span class="toggle-label">Cap evergreen uplift at 3%</span>
                <span class="toggle-hint">Removes uncapped annual renewal price escalation</span>
              </span>
              <input type="checkbox" id="sim-uplift" ${n.simInput.capEvergreenUpliftPct===3?"checked":""} />
            </label>

            <label class="toggle-row">
              <span>
                <span class="toggle-label">Negotiate 25% ACV discount &amp; retire duplicate tool</span>
                <span class="toggle-hint">Aligns spend below budget cap &amp; consolidates overlap</span>
              </span>
              <input type="checkbox" id="sim-spend" ${n.simInput.retireDuplicateVendor?"checked":""} />
            </label>

            <label class="toggle-row">
              <span>
                <span class="toggle-label">Raise liability cap to 12m + 2x breach supercap</span>
                <span class="toggle-hint">Matches corporate Legal Playbook &amp; IP indemnity</span>
              </span>
              <input type="checkbox" id="sim-legal" ${n.simInput.enableBreachSupercap2x?"checked":""} />
            </label>

            <label class="toggle-row">
              <span>
                <span class="toggle-label">Simulate InfoSec + Legal + FP&amp;A quorum</span>
                <span class="toggle-hint">Independent cross-functional committee signoff</span>
              </span>
              <input type="checkbox" id="sim-quorum" ${n.simInput.grantCommitteeQuorum?"checked":""} />
            </label>
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-sim-full">Apply PO-ready redline</button>
            <button type="button" class="btn" id="btn-sim-reset">Reset simulation</button>
          </div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">PO Readiness Packet Export</h2>
              <p class="panel-subtitle">Pending quorum: ${o.pendingQuorumRoles.length===0?"None":d(o.pendingQuorumRoles.join(", "))}</p>
            </div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn" id="btn-export-md">${S("file")}<span>Export Markdown</span></button>
            <button type="button" class="btn" id="btn-export-adf">${S("terminal")}<span>Export Jira ADF v1</span></button>
          </div>
          ${n.exportedFormat?`<div class="code-box">${d(n.exportedText)}</div>`:""}
        </section>
      </div>
    </div>
  `}function Re(e,t,o,a){let r=n.tamperDrillActive?n.tamperedLedger??ne(a):a,i=F(r),p=[{id:e.infoSecReviewer.accountId,label:`${e.infoSecReviewer.displayName} \u2014 InfoSec Lead`},{id:e.legalCounsel.accountId,label:`${e.legalCounsel.displayName} \u2014 Commercial Legal Counsel`},{id:e.fpaApprover.accountId,label:`${e.fpaApprover.displayName} \u2014 FP&A Finance Director`},{id:e.requester.accountId,label:`${e.requester.displayName} \u2014 Department Buyer (Blocked Self-Approval Test)`}],c=r.length===0?`<tr><td colspan="5" class="kpi-meta">No committee signoffs recorded yet for ${d(e.jiraIssueKey)}.</td></tr>`:r.map(s=>`
          <tr>
            <td class="mono tabular">#${s.seq}</td>
            <td>${Q(s.verdict)}</td>
            <td><strong>${d(s.approverName)}</strong><div class="mono">${d(s.approverRole)}</div></td>
            <td>${d(s.rationale)}</td>
            <td class="mono">${d(s.entryHash.slice(0,14))}...</td>
          </tr>
        `).join("");return`
    <section class="panel" style="margin-top: 16px;">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Teamwork Graph Quorum &amp; Sub-Processor Dependency Topology</h2>
          <p class="panel-subtitle">${d(o.summary)} Cycle check: ${o.hasCycles?"Cycle detected":"Acyclic DAG verified"}</p>
        </div>
        <span class="env-tag">Buyer: ${d(e.requester.displayName)} (${d(e.requester.graphNodeId)})</span>
      </div>
      <div class="svg-wrap">${$e(o)}</div>
    </section>

    <div class="workspace-grid">
      <section class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Committee Signoff &amp; Anti-Requester Guard</h2>
            <p class="panel-subtitle">Department Buyers cannot solo-approve Finance, Legal, or InfoSec gates</p>
          </div>
          ${Q(t.verdict)}
        </div>

        <div class="form-grid">
          <div class="field full">
            <label class="field-label" for="signoff-approver">Committee approver identity</label>
            <select id="signoff-approver">
              ${p.map(s=>`<option value="${d(s.id)}" ${n.approverId===s.id?"selected":""}>${d(s.label)}</option>`).join("")}
            </select>
          </div>

          <div class="field">
            <label class="field-label" for="signoff-verdict">Target verdict</label>
            <select id="signoff-verdict">
              <option value="APPROVED_TO_PO" ${n.signoffVerdict==="APPROVED_TO_PO"?"selected":""}>APPROVED_TO_PO</option>
              <option value="REVIEW_REQUIRED" ${n.signoffVerdict==="REVIEW_REQUIRED"?"selected":""}>REVIEW_REQUIRED</option>
              <option value="PO_BLOCKED" ${n.signoffVerdict==="PO_BLOCKED"?"selected":""}>PO_BLOCKED</option>
            </select>
          </div>

          <div class="field">
            <label class="field-label">Jira audit comment</label>
            <label class="toggle-row" style="padding: 6px 10px;">
              <span class="toggle-label">Post ADF comment to ${d(e.jiraIssueKey)}</span>
              <input type="checkbox" id="signoff-jira" ${n.signoffPostJira?"checked":""} />
            </label>
          </div>

          <div class="field full">
            <label class="field-label" for="signoff-rationale">Verification rationale (recorded in SHA-256 chain)</label>
            <textarea id="signoff-rationale" rows="3">${d(n.signoffRationale)}</textarea>
          </div>
        </div>

        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="btn-submit-signoff">Record SHA-256 committee signoff</button>
          <button type="button" class="btn ${n.tamperDrillActive?"btn-primary":"btn-danger"}" id="btn-tamper-drill">
            ${n.tamperDrillActive?"Restore verified ledger":"Run SHA-256 tamper drill"}
          </button>
        </div>

        ${n.signoffFeedback?`<div class="feedback-box ${n.signoffFeedback.ok?"feedback-ok":"feedback-err"}">${d(n.signoffFeedback.text)}</div>`:""}
      </section>

      <section class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">FIPS 180-4 SHA-256 Procurement Signoff Ledger</h2>
            <p class="panel-subtitle">${d(i.message)}</p>
          </div>
          ${i.valid?te("PASS"):te("FAIL")}
        </div>
        <div class="clause-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Seq</th>
                <th>Verdict</th>
                <th>Approver</th>
                <th>Rationale</th>
                <th>Entry Hash</th>
              </tr>
            </thead>
            <tbody>${c}</tbody>
          </table>
        </div>
      </section>
    </div>
  `}function Oe(e){let o=e.deals.map(a=>{let r=e.evaluations[a.dealId];return{deal:a,ev:r}}).filter(({ev:a})=>n.radarFilter==="ALL"?!0:a.verdict===n.radarFilter).sort((a,r)=>a.ev.optOutSlackDays-r.ev.optOutSlackDays||a.ev.overallScore-r.ev.overallScore).map(({deal:a,ev:r})=>`
      <tr>
        <td>
          <strong>${d(a.jiraIssueKey)}</strong>
          <div class="kpi-meta">${d(a.vendorName)}</div>
        </td>
        <td class="tabular mono">$${a.commercial.acvUsd.toLocaleString("en-US")}</td>
        <td class="tabular mono">${a.renewal.daysUntilOptOutDeadline}d / ${a.renewal.terminationNoticeDays}d (${r.optOutSlackDays}d slack)</td>
        <td class="tabular mono">${a.evidence.daysUntilExpiry}d</td>
        <td class="tabular mono">${r.overallScore}/100</td>
        <td>${Q(r.verdict)}</td>
        <td>
          <button type="button" class="btn btn-select-deal" data-deal-id="${d(a.dealId)}">Inspect</button>
        </td>
      </tr>
    `).join("");return`
    <section class="panel" style="margin-top: 16px;">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Auto-Renewal Opt-Out &amp; SOC2 Freshness Radar</h2>
          <p class="panel-subtitle">Sorted by tightest opt-out notice slack across active SaaS procurement requests</p>
        </div>
        <div class="select-group">
          <label class="select-label" for="radar-filter">Verdict filter</label>
          <select id="radar-filter">
            <option value="ALL" ${n.radarFilter==="ALL"?"selected":""}>All deals</option>
            <option value="PO_BLOCKED" ${n.radarFilter==="PO_BLOCKED"?"selected":""}>PO_BLOCKED</option>
            <option value="REVIEW_REQUIRED" ${n.radarFilter==="REVIEW_REQUIRED"?"selected":""}>REVIEW_REQUIRED</option>
            <option value="APPROVED_TO_PO" ${n.radarFilter==="APPROVED_TO_PO"?"selected":""}>APPROVED_TO_PO</option>
          </select>
        </div>
      </div>

      <div class="clause-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Vendor Deal</th>
              <th>ACV</th>
              <th>Opt-Out / Notice (Slack)</th>
              <th>SOC2 Runway</th>
              <th>Score</th>
              <th>Verdict</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>${o}</tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Rovo Agent &amp; MCP Server Workbench</h2>
          <p class="panel-subtitle">Execute ProcureShield MCP actions with grounded 5-step reasoning traces and Atlassian citations</p>
        </div>
        <div class="select-group">
          <select id="mcp-tool-select">
            <option value="audit-vendor-gates" ${n.mcpTool==="audit-vendor-gates"?"selected":""}>audit-vendor-gates</option>
            <option value="simulate-contract-renegotiation" ${n.mcpTool==="simulate-contract-renegotiation"?"selected":""}>simulate-contract-renegotiation</option>
            <option value="inspect-renewal-radar" ${n.mcpTool==="inspect-renewal-radar"?"selected":""}>inspect-renewal-radar</option>
            <option value="record-committee-signoff" ${n.mcpTool==="record-committee-signoff"?"selected":""}>record-committee-signoff</option>
          </select>
          <button type="button" class="btn btn-primary" id="btn-run-mcp">Run MCP action</button>
        </div>
      </div>

      ${n.mcpResult?`
          <div class="feedback-box ${n.mcpResult.ok?"feedback-ok":"feedback-err"}">
            <strong>${d(n.mcpResult.tool)}:</strong> ${d(n.mcpResult.summary)}
          </div>
          <ul class="trace-list" style="list-style: none; padding-left: 0;">
            ${n.mcpResult.reasoningTrace.map(a=>`<li>${d(a)}</li>`).join("")}
          </ul>
          <div class="gate-metrics-row" style="margin-top: 12px;">
            <span class="metric-chip mono">Jira: ${d(n.mcpResult.citations.jiraKeys.join(", "))}</span>
            <span class="metric-chip mono">Confluence: ${d(n.mcpResult.citations.confluenceIds.join(", "))}</span>
            <span class="metric-chip mono">Graph Nodes: ${n.mcpResult.citations.teamworkGraphNodes.length}</span>
          </div>
          <div class="code-box">${d(JSON.stringify(n.mcpResult.data,null,2))}</div>
        `:'<p class="panel-subtitle">Select an action above and click Run MCP action to inspect live JSON payloads and citations.</p>'}
    </section>
  `}function E(){let e=document.getElementById("app");if(!e)return;let t=_();if(!t||!n.workspace){e.innerHTML='<div class="app-shell"><div class="panel">Loading ProcureShield Forge workspace...</div></div>';return}let{deal:o,evaluation:a,topology:r,ledger:i}=t,p=n.activeTab==="gates"?ke(o,a,r,i):n.activeTab==="quorum"?Re(o,a,r,i):Oe(n.workspace);e.innerHTML=`
    <div class="app-shell">
      <header class="topbar">
        <div class="brand-group">
          <div class="brand-mark">${S("shield")}</div>
          <div>
            <h1 class="brand-title">ProcureShield Forge</h1>
            <p class="brand-subtitle">SaaS vendor risk, SOC2/DPA freshness &amp; auto-renewal opt-out control desk</p>
          </div>
        </div>

        <div class="topbar-controls">
          <div class="select-group">
            <label class="select-label" for="deal-selector">Procurement deal</label>
            <select id="deal-selector">
              ${n.workspace.deals.map(c=>`<option value="${d(c.dealId)}" ${c.dealId===o.dealId?"selected":""}>${d(c.jiraIssueKey)} \u2014 ${d(c.vendorName)}</option>`).join("")}
            </select>
          </div>
          ${Q(a.verdict)}
          <span class="env-tag mono">${n.workspace.mode==="forge-live"?"Forge Live":"Standalone Preview"}</span>
        </div>
      </header>

      <section class="kpi-strip">
        <div class="kpi-card">
          <div class="kpi-label">Procurement readiness</div>
          <div class="kpi-value tabular">${a.overallScore} / 100</div>
          <div class="kpi-meta">${a.blockerCount} blocker(s), ${a.warningCount} warning(s)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Opt-out notice slack</div>
          <div class="kpi-value tabular">${a.optOutSlackDays} days</div>
          <div class="kpi-meta">${o.renewal.daysUntilOptOutDeadline}d left vs ${o.renewal.terminationNoticeDays}d notice</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Annual contract value</div>
          <div class="kpi-value tabular">$${o.commercial.acvUsd.toLocaleString("en-US")}</div>
          <div class="kpi-meta">Cap $${o.commercial.budgetCapUsd.toLocaleString("en-US")} (${o.commercial.termMonths}m TCV $${o.commercial.tcvUsd.toLocaleString("en-US")})</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Committee quorum</div>
          <div class="kpi-value">${a.quorumSatisfied?"Complete":`${3-r.pendingQuorumRoles.length} / 3`}</div>
          <div class="kpi-meta">${a.quorumSatisfied?"InfoSec, Legal, FP&A signed":`Pending: ${d(r.pendingQuorumRoles.join(", "))}`}</div>
        </div>
      </section>

      <nav class="tab-bar" aria-label="Workspace views">
        <button type="button" class="tab-btn ${n.activeTab==="gates"?"active":""}" data-tab="gates">
          ${S("shield")}<span>Vendor Gates &amp; Redline Simulator</span>
        </button>
        <button type="button" class="tab-btn ${n.activeTab==="quorum"?"active":""}" data-tab="quorum">
          ${S("users")}<span>Quorum Graph &amp; SHA-256 Ledger</span>
        </button>
        <button type="button" class="tab-btn ${n.activeTab==="radar"?"active":""}" data-tab="radar">
          ${S("clock")}<span>Renewal Radar &amp; Rovo MCP</span>
        </button>
      </nav>

      <main>${p}</main>
    </div>
  `,Fe()}async function M(){let e=_();e&&(n.simResult=await be(e.deal.dealId,n.simInput),E())}function Fe(){document.getElementById("deal-selector")?.addEventListener("change",async e=>{let t=e.target.value;n.selectedDealId=t,n.simInput={},n.simResult=null,n.signoffFeedback=null,n.tamperDrillActive=!1,n.tamperedLedger=null,n.exportedFormat=null,n.workspace=await W(t),E()}),document.querySelectorAll("[data-tab]").forEach(e=>{e.addEventListener("click",()=>{n.activeTab=e.dataset.tab??"gates",E()})}),document.getElementById("sim-bridge")?.addEventListener("change",async e=>{let t=e.target.checked;n.simInput={...n.simInput,attachBridgeLetter:t,clearOpenPentestFindings:t},await M()}),document.getElementById("sim-dpa")?.addEventListener("change",async e=>{n.simInput={...n.simInput,executeDpaAndApproveSubProcessors:e.target.checked},await M()}),document.getElementById("sim-optout")?.addEventListener("input",async e=>{n.simInput={...n.simInput,optOutDeadlineExtensionDays:Number(e.target.value)},await M()}),document.getElementById("sim-uplift")?.addEventListener("change",async e=>{n.simInput={...n.simInput,capEvergreenUpliftPct:e.target.checked?3:void 0},await M()}),document.getElementById("sim-spend")?.addEventListener("change",async e=>{let t=e.target.checked;n.simInput={...n.simInput,negotiatedAcvDiscountPct:t?25:void 0,retireDuplicateVendor:t},await M()}),document.getElementById("sim-legal")?.addEventListener("change",async e=>{let t=e.target.checked;n.simInput={...n.simInput,raiseLiabilityCapMonths:t?12:void 0,enableBreachSupercap2x:t},await M()}),document.getElementById("sim-quorum")?.addEventListener("change",async e=>{n.simInput={...n.simInput,grantCommitteeQuorum:e.target.checked},await M()}),document.getElementById("btn-sim-full")?.addEventListener("click",async()=>{n.simInput={attachBridgeLetter:!0,clearOpenPentestFindings:!0,executeDpaAndApproveSubProcessors:!0,optOutDeadlineExtensionDays:75,capEvergreenUpliftPct:3,negotiatedAcvDiscountPct:25,retireDuplicateVendor:!0,raiseLiabilityCapMonths:12,enableBreachSupercap2x:!0,grantCommitteeQuorum:!0},await M()}),document.getElementById("btn-sim-reset")?.addEventListener("click",async()=>{n.simInput={},n.simResult=null,E()}),document.getElementById("btn-export-md")?.addEventListener("click",async()=>{let e=_();if(!e)return;let t=await de(e.deal.dealId);n.exportedFormat="markdown",n.exportedText=t.markdown,E()}),document.getElementById("btn-export-adf")?.addEventListener("click",async()=>{let e=_();if(!e)return;let t=await de(e.deal.dealId);n.exportedFormat="adf",n.exportedText=JSON.stringify(t.adf,null,2),E()}),document.getElementById("signoff-approver")?.addEventListener("change",e=>{n.approverId=e.target.value}),document.getElementById("signoff-verdict")?.addEventListener("change",e=>{n.signoffVerdict=e.target.value}),document.getElementById("signoff-jira")?.addEventListener("change",e=>{n.signoffPostJira=e.target.checked}),document.getElementById("signoff-rationale")?.addEventListener("input",e=>{n.signoffRationale=e.target.value}),document.getElementById("btn-submit-signoff")?.addEventListener("click",async()=>{let e=_();if(!e)return;let o=[e.deal.infoSecReviewer,e.deal.legalCounsel,e.deal.fpaApprover,e.deal.requester].find(r=>r.accountId===n.approverId)??e.deal.infoSecReviewer,a=await Ie({dealOrIssueKey:e.deal.dealId,verdict:n.signoffVerdict,approverId:o.accountId,approverName:o.displayName,approverRole:o.role,rationale:n.signoffRationale,postJiraComment:n.signoffPostJira});n.signoffFeedback={ok:a.ok,text:a.ok?`Recorded SHA-256 signoff #${a.ledger[a.ledger.length-1]?.seq??1} by ${o.displayName}.`:a.error??"Committee signoff rejected."},n.workspace=await W(e.deal.dealId),E()}),document.getElementById("btn-tamper-drill")?.addEventListener("click",()=>{let e=_();e&&(n.tamperDrillActive=!n.tamperDrillActive,n.tamperedLedger=n.tamperDrillActive?ne(e.ledger):null,E())}),document.getElementById("radar-filter")?.addEventListener("change",e=>{n.radarFilter=e.target.value,E()}),document.querySelectorAll(".btn-select-deal").forEach(e=>{e.addEventListener("click",async()=>{let t=e.dataset.dealId;t&&(n.selectedDealId=t,n.activeTab="gates",n.simInput={},n.simResult=null,n.workspace=await W(t),E())})}),document.getElementById("mcp-tool-select")?.addEventListener("change",e=>{n.mcpTool=e.target.value}),document.getElementById("btn-run-mcp")?.addEventListener("click",async()=>{let e=_();if(!e)return;let t=n.mcpTool==="inspect-renewal-radar"?{projectOrVendorKey:"PROC"}:n.mcpTool==="simulate-contract-renegotiation"?{dealOrIssueKey:e.deal.dealId,attachBridgeLetter:!0,clearOpenPentestFindings:!0,executeDpaAndApproveSubProcessors:!0,optOutDeadlineExtensionDays:75,capEvergreenUpliftPct:3,negotiatedAcvDiscountPct:25,retireDuplicateVendor:!0,raiseLiabilityCapMonths:12,enableBreachSupercap2x:!0,grantCommitteeQuorum:!0}:n.mcpTool==="record-committee-signoff"?{dealOrIssueKey:e.deal.dealId,verdict:e.evaluation.verdict==="APPROVED_TO_PO"?"APPROVED_TO_PO":"REVIEW_REQUIRED",approverId:e.deal.infoSecReviewer.accountId,approverName:e.deal.infoSecReviewer.displayName,approverRole:e.deal.infoSecReviewer.role,rationale:"MCP automated compliance checkpoint verified against live gate evaluation."}:{dealOrIssueKey:e.deal.dealId};n.mcpResult=await ce(n.mcpTool,t),n.workspace=await W(e.deal.dealId),E()})}async function Le(){n.workspace=await W("PROC-201"),n.workspace&&(n.selectedDealId=n.workspace.activeDealId,n.mcpResult=await ce("audit-vendor-gates",{dealOrIssueKey:n.selectedDealId})),E()}Le();
