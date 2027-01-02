import React from 'react';
import {
  buildAgreementModel,
  getPronouns,
  type LeaveAndLicenseDraft,
} from '../lib/leaveAndLicense';

interface AgreementPreviewProps {
  draft: LeaveAndLicenseDraft;
  highlightBold: boolean;
  pageFilter: 'all' | 'p1' | 'p2' | 'p3' | 'p4' | 'schedule' | 'receipt';
}

const BoldVar: React.FC<{ highlight: boolean; children: React.ReactNode }> = ({
  highlight,
  children,
}) => (
  <strong
    className={`font-bold text-[#111111] ${
      highlight
        ? 'bg-[#F7F1E5] border-b border-[#B99A68] px-0.5 rounded-[2px]'
        : ''
    }`}
  >
    {children}
  </strong>
);

const PageSheet: React.FC<{
  pageNum: string;
  label: string;
  showInitials?: boolean;
  children: React.ReactNode;
}> = ({ pageNum, label, showInitials = false, children }) => (
  <article
    data-agreement-page={pageNum}
    className="bg-white border border-[#DFD8CA] shadow-[0_14px_40px_-20px_rgba(23,23,23,0.18)] rounded-[4px] w-full max-w-[740px] mx-auto px-6 sm:px-11 py-8 sm:py-11 flex flex-col justify-between min-h-[520px] sm:min-h-[820px] text-[#171717]"
    style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
  >
    <div className="flex flex-col gap-3.5 text-[12.5px] sm:text-[13.5px] leading-[1.78]">
      {children}
    </div>
    <footer className="mt-8 pt-4 border-t border-[#EFECE6] flex flex-col gap-3 text-[10px] text-[#77736D]">
      {showInitials && (
        <div className="flex items-center justify-between gap-4 pt-3">
          <div className="w-32 sm:w-40 border-t border-[#A8A29A] pt-1 text-center">
            Licensor Initials
          </div>
          <div className="w-32 sm:w-40 border-t border-[#A8A29A] pt-1 text-center">
            Licensee Initials
          </div>
        </div>
      )}
      <div className="flex items-center justify-between font-sans uppercase tracking-[0.08em]">
        <span>{label}</span>
        <span>Page {pageNum}</span>
      </div>
    </footer>
  </article>
);

export const AgreementPreview: React.FC<AgreementPreviewProps> = ({
  draft,
  highlightBold,
  pageFilter,
}) => {
  const m = buildAgreementModel(draft);
  const licensorPron = getPronouns(draft.licensorGender);
  const licenseePron = getPronouns(draft.licenseeGender);
  const show = (id: AgreementPreviewProps['pageFilter']) =>
    pageFilter === 'all' || pageFilter === id;
  const depositQual = draft.interestFreeDeposit ? ' (interest-free)' : '';
  const hasCustomClause = Boolean(draft.customClause.trim());

  return (
    <div className="flex flex-col gap-6 print:gap-0">
      {/* PAGE 1: Stamp Header, Parties & Recitals */}
      {show('p1') && (
        <PageSheet pageNum="1" label="Agreement & Parties" showInitials>
          {draft.includeStampHeader && (
            <div className="border border-[#B99A68] bg-[#FAF8F4] rounded-[4px] px-4 py-3 text-center mb-2">
              <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#171717]">
                India Non-Judicial Stamp Paper Reference
              </p>
              <p className="text-[11px] text-[#57534E] mt-0.5">
                {m.stampLine || 'MAHARASHTRA · Rs. 100 Non-Judicial'}
              </p>
            </div>
          )}

          <h2 className="text-center font-bold text-[15px] sm:text-[17px] tracking-[0.04em] underline underline-offset-4 my-2">
            {m.title}
          </h2>

          <p>
            THIS AGREEMENT MADE AND entered into at{' '}
            <BoldVar highlight={highlightBold}>
              {draft.executionPlace.trim() || '____________________'}
            </BoldVar>{' '}
            on this{' '}
            <BoldVar highlight={highlightBold}>{m.executionDateLong}</BoldVar>.
          </p>

          <p className="text-center font-bold tracking-[0.08em] py-1">BETWEEN</p>

          <p>
            <BoldVar highlight={highlightBold}>{m.licensorFullName}</BoldVar>, AGE{' '}
            <BoldVar highlight={highlightBold}>
              {draft.licensorAge.trim() || '____'}
            </BoldVar>{' '}
            YEARS, {draft.licensorNationality || 'an Indian Inhabitant'}, residing at{' '}
            <BoldVar highlight={highlightBold}>
              {draft.licensorAddress.trim() || '________________________________________'}
            </BoldVar>{' '}
            hereinafter called and referred to as{' '}
            <strong className="font-bold">&ldquo;THE LICENSOR- OWNER&rdquo;</strong>{' '}
            (which expression shall unless it be repugnant to the context or meaning
            thereof be deemed to mean and include {licensorPron.heirs}) of the First
            Part.
          </p>

          <p className="text-center font-bold tracking-[0.08em] py-1">AND</p>

          <p>
            <BoldVar highlight={highlightBold}>{m.licenseeFullName}</BoldVar>, AGE{' '}
            <BoldVar highlight={highlightBold}>
              {draft.licenseeAge.trim() || '____'}
            </BoldVar>{' '}
            YEARS, {draft.licenseeNationality || 'an Indian Inhabitant'}, residing at{' '}
            <BoldVar highlight={highlightBold}>
              {draft.licenseeAddress.trim() || '________________________________________'}
            </BoldVar>{' '}
            hereinafter called and referred to as{' '}
            <strong className="font-bold">&ldquo;THE LICENSEE&rdquo;</strong> (which
            expression shall unless it be repugnant to the context or meaning thereof
            be deemed to mean and include {licenseePron.heirs}) of the Other Part.
          </p>

          <div className="pt-2">
            <p className="font-bold underline underline-offset-4 mb-1">WHEREAS</p>
            <p>
              The Licensor is the rightful owner of{' '}
              <BoldVar highlight={highlightBold}>{m.premisesFull}</BoldVar>{' '}
              (hereinafter called and referred to as &ldquo;THE SAID PREMISES&rdquo;).
            </p>
          </div>

          <div className="pt-1">
            <p className="font-bold underline underline-offset-4 mb-1">AND WHEREAS</p>
            <p>
              The Licensee, being temporarily in need of{' '}
              {draft.premisesPurpose === 'COMMERCIAL'
                ? `a commercial purpose for ${licenseePron.possessive} lawful business`
                : `a residential purpose for ${licenseePron.reflexive} and ${licenseePron.possessive} family`}
              , has requested the Licensor to allow the Licensee to use and occupy the
              said premises on the terms and conditions hereinafter contained.
            </p>
          </div>
        </PageSheet>
      )}

      {/* PAGE 2: Primary Term, Fee & Deposit Clauses (1–5) */}
      {show('p2') && (
        <PageSheet pageNum="2" label="Term & Financial Clauses" showInitials>
          <p className="font-bold tracking-[0.02em]">
            NOW IT IS HEREBY AGREED BY AND BETWEEN THE PARTIES HERETO AS FOLLOWS :-
          </p>

          <ol className="flex flex-col gap-3.5 list-none pl-0">
            <li className="grid grid-cols-[26px_1fr] gap-1">
              <span className="font-bold">1.</span>
              <span>
                The Licensor does hereby grant to the LICENSEE the permission to enter
                into and occupy the said premises for a period of{' '}
                <BoldVar highlight={highlightBold}>{m.durationLabel}</BoldVar> from{' '}
                <BoldVar highlight={highlightBold}>{m.dateRangeLabel}</BoldVar>. The
                Licensee covenants with the LICENSOR that the LICENSEE shall observe
                and perform the following terms and conditions:-
              </span>
            </li>
            <li className="grid grid-cols-[26px_1fr] gap-1">
              <span className="font-bold">2.</span>
              <span>
                The LICENSEE agrees with the Licensor that the Licensee will observe
                and perform the following terms and conditions to pay a monthly License
                fee of{' '}
                <BoldVar highlight={highlightBold}>
                  {m.feeDisplay} {m.feeWords}
                </BoldVar>{' '}
                to the Licensor.
              </span>
            </li>
            <li className="grid grid-cols-[26px_1fr] gap-1">
              <span className="font-bold">3.</span>
              <span>
                The Licensee agrees to pay to the Licensor a sum of{' '}
                <BoldVar highlight={highlightBold}>
                  {m.depositDisplay} {m.depositWords}
                </BoldVar>{' '}
                as a Security Deposit{depositQual} simultaneously with the execution of
                these presents.
              </span>
            </li>
            <li className="grid grid-cols-[26px_1fr] gap-1">
              <span className="font-bold">4.</span>
              <span>
                The said Security Deposit, i.e., of{' '}
                <BoldVar highlight={highlightBold}>
                  {m.depositDisplay} {m.depositWords}
                </BoldVar>{' '}
                shall be refunded by the Licensor to the Licensee, simultaneously with
                the handing over of the vacant possession of the said premises on the
                termination or earlier determination of this Licence.
              </span>
            </li>
            <li className="grid grid-cols-[26px_1fr] gap-1">
              <span className="font-bold">5.</span>
              <span>
                The Licensor hereby confirms having granted to the Licensee a License
                to occupy and use the said premises for the{' '}
                <BoldVar highlight={highlightBold}>{m.purposeWord}</BoldVar> purpose
                and the Licensee shall have no right to transfer or part with the
                benefit of this License to any other person, nor shall{' '}
                {licenseePron.subject} use it for any other purpose. The Licensee will
                use the said premises for a{' '}
                <BoldVar highlight={highlightBold}>{m.purposeWord}</BoldVar> purpose,
                and is not allowed to give any part of the premises on a rental basis
                to any other person.
              </span>
            </li>
          </ol>
        </PageSheet>
      )}

      {/* PAGE 3: Covenants (6–9 & a) */}
      {show('p3') && (
        <PageSheet pageNum="3" label="Covenants & Notice Period" showInitials>
          <ol className="flex flex-col gap-3.5 list-none pl-0">
            <li className="grid grid-cols-[26px_1fr] gap-1">
              <span className="font-bold">6.</span>
              <span>
                The Licensee shall pay charges as per the Bill for Electricity, and the
                Licensor shall pay taxes and all other outgoing costs of society for
                the said premises.
              </span>
            </li>
            <li className="grid grid-cols-[26px_1fr] gap-1">
              <span className="font-bold">7.</span>
              <span>
                The Licensee shall not carry out or cause to be carried out any
                structural additions or alterations in the said premises without prior
                permission in writing from the Licensor.
              </span>
            </li>
            <li className="grid grid-cols-[26px_1fr] gap-1">
              <span className="font-bold">8.</span>
              <span>
                The Licensor shall, at {licensorPron.possessive} own cost, carry out
                all major repairs to the said premises, and the Licensee shall carry
                out all minor repairs as may be necessary to keep the said premises in
                good condition.
              </span>
            </li>
            <li className="grid grid-cols-[26px_1fr] gap-1">
              <span className="font-bold">9.</span>
              <span>
                In case the License fee is in arrears for more than{' '}
                <BoldVar highlight={highlightBold}>
                  {draft.arrearsThreshold.trim() || 'one month'}
                </BoldVar>
                , the Licensor would be entitled to revoke the License hereby granted.
                In that case, the Licensee shall vacate with all people using the said
                premises with their belongings and deliver the vacant and peaceful
                possession of the said premises to the Licensor.
              </span>
            </li>
          </ol>

          <p className="font-bold pt-2">
            AND IT IS HEREBY AGREED BY AND BETWEEN THE PARTIES HERETO AS FOLLOWS :
          </p>

          <div className="grid grid-cols-[26px_1fr] gap-1">
            <span className="font-bold">a.</span>
            <span>
              For vacation of the said premises,{' '}
              <BoldVar highlight={highlightBold}>
                {draft.noticePeriod.trim() || 'one month'}&rsquo;s notice
              </BoldVar>{' '}
              on either side is required to be given and at the time of vacating the
              said premises a joint inspection shall be carried out by the Licensor or
              their agent and the Licensee, to assess any damage if any caused to the
              said Premises. The Licensor shall deduct the proportionate amount from
              the security deposit, and the balance of the deposit will be returned
              only after repossession of the said premises.
            </span>
          </div>
        </PageSheet>
      )}

      {/* PAGE 4: Additional Clauses (b–g) & Amenities Table */}
      {show('p4') && (
        <PageSheet pageNum="4" label="Special Clauses & Amenities" showInitials>
          <ol className="flex flex-col gap-3.5 list-none pl-0">
            <li className="grid grid-cols-[26px_1fr] gap-1">
              <span className="font-bold">b.</span>
              <span>
                The Licensee shall be only a Licensee entitled to make use of the said
                premises, as herein provided, by virtue of these presents and shall not
                claim any right, title, or interest of whatsoever nature in the said
                premises. It is clearly understood that nothing herein contained shall
                be construed to create any interest in the Licensee&rsquo;s favor,
                other than a right to use and occupy the said premises during the
                period of the Licence.
              </span>
            </li>
            <li className="grid grid-cols-[26px_1fr] gap-1">
              <span className="font-bold">c.</span>
              <span>
                The Licensor shall refund to the Licensee the security deposit, after
                deducting the cost of any damage and electricity bills in arrears at
                the time of receiving vacant and peaceful re-possession of the said
                premises from the Licensee.
              </span>
            </li>
            <li className="grid grid-cols-[26px_1fr] gap-1">
              <span className="font-bold">d.</span>
              <span>
                The Licensee shall use the said premises for{' '}
                <BoldVar highlight={highlightBold}>{m.purposeWord}</BoldVar> purpose
                only.
              </span>
            </li>
            <li className="grid grid-cols-[26px_1fr] gap-1">
              <span className="font-bold">e.</span>
              <span>
                {draft.originalRetainedBy === 'Both Parties (Duplicate Executed)'
                  ? 'This agreement is executed in duplicate, and each party shall retain one signed original copy.'
                  : 'The original copy of this agreement shall be retained by the Licensor.'}
              </span>
            </li>
            <li className="grid grid-cols-[26px_1fr] gap-1">
              <span className="font-bold">f.</span>
              <span>
                The Licensee shall keep the premises in good condition and shall not
                make any additions or alterations in the said premises.
              </span>
            </li>
            {hasCustomClause && (
              <li className="grid grid-cols-[26px_1fr] gap-1">
                <span className="font-bold">g.</span>
                <span>{draft.customClause.trim()}</span>
              </li>
            )}
            <li className="grid grid-cols-[26px_1fr] gap-1">
              <span className="font-bold">{hasCustomClause ? 'h.' : 'g.'}</span>
              <div className="flex flex-col gap-3">
                <span>
                  The Licensor has provided the following Amenities in the said flat
                  without any compensation:
                </span>
                <div className="flex flex-col gap-2 pl-2">
                  {draft.amenities.map((item, idx) => (
                    <div
                      key={item.id}
                      className="grid grid-cols-[minmax(130px,1fr)_16px_110px] items-baseline gap-1 text-[13px]"
                    >
                      <span>
                        {idx + 1}. {item.label || 'Item'}
                      </span>
                      <span>:</span>
                      {item.quantity.trim() ? (
                        <BoldVar highlight={highlightBold}>
                          {item.quantity.trim()} nos
                        </BoldVar>
                      ) : (
                        <span className="inline-flex items-baseline gap-1">
                          <span className="inline-block w-16 border-b border-[#57534E]" />
                          <span>nos</span>
                        </span>
                      )}
                    </div>
                  ))}
                  <div className="grid grid-cols-[minmax(130px,1fr)_16px_110px] items-baseline gap-1 text-[13px]">
                    <span>{draft.amenities.length + 1}. Etc.</span>
                    <span>:</span>
                    <span className="inline-block w-24 border-b border-[#57534E]" />
                  </div>
                </div>
              </div>
            </li>
          </ol>
        </PageSheet>
      )}

      {/* PAGE 5: Schedule of Property & Signatures */}
      {show('schedule') && (
        <PageSheet pageNum="5" label="Schedule of Property & Execution">
          <h3 className="text-center font-bold text-[15px] tracking-[0.04em] underline underline-offset-4 mb-2">
            SCHEDULE OF PROPERTY
          </h3>
          <p>
            <BoldVar highlight={highlightBold}>{m.premisesFull}</BoldVar>
          </p>
          <p className="pt-2">
            IN WITNESS WHEREOF, the parties hereto have set and subscribed their
            respective hands the day and year first hereinabove written.
          </p>

          <div className="pt-6 flex flex-col gap-10">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px] gap-6 items-start">
              <div className="flex flex-col gap-1">
                <p>SIGNED AND DELIVERED by the</p>
                <p>WITHIN NAMED &ldquo;LICENSOR&rdquo;</p>
                <p>
                  <BoldVar highlight={highlightBold}>{m.licensorFullName}</BoldVar>
                </p>
                <p className="pt-1">In the presence of .....</p>
                <p className="pt-4">
                  1. MR./MS.{' '}
                  {draft.witness1Name.trim() ? (
                    <BoldVar highlight={highlightBold}>{draft.witness1Name.trim()}</BoldVar>
                  ) : (
                    <span className="inline-block w-40 border-b border-[#57534E]" />
                  )}
                </p>
                <p className="pt-3">
                  2. MR./MS.{' '}
                  {draft.witness2Name.trim() ? (
                    <BoldVar highlight={highlightBold}>{draft.witness2Name.trim()}</BoldVar>
                  ) : (
                    <span className="inline-block w-40 border-b border-[#57534E]" />
                  )}
                </p>
              </div>
              <div className="sm:pt-12">
                <div className="border-t border-[#171717] pt-1.5 text-center text-[11px] text-[#57534E]">
                  Licensor Signature
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px] gap-6 items-start">
              <div className="flex flex-col gap-1">
                <p>SIGNED AND DELIVERED by the</p>
                <p>WITHIN NAMED &ldquo;LICENSEE&rdquo;</p>
                <p>
                  <BoldVar highlight={highlightBold}>{m.licenseeFullName}</BoldVar>
                </p>
                <p className="pt-1">In the presence of .....</p>
                <p className="pt-4">
                  1. MR./MS.{' '}
                  {draft.licenseeWitness1Name.trim() ? (
                    <BoldVar highlight={highlightBold}>
                      {draft.licenseeWitness1Name.trim()}
                    </BoldVar>
                  ) : (
                    <span className="inline-block w-40 border-b border-[#57534E]" />
                  )}
                </p>
                <p className="pt-3">
                  2. MR./MS.{' '}
                  {draft.licenseeWitness2Name.trim() ? (
                    <BoldVar highlight={highlightBold}>
                      {draft.licenseeWitness2Name.trim()}
                    </BoldVar>
                  ) : (
                    <span className="inline-block w-40 border-b border-[#57534E]" />
                  )}
                </p>
              </div>
              <div className="sm:pt-12">
                <div className="border-t border-[#171717] pt-1.5 text-center text-[11px] text-[#57534E]">
                  Licensee Signature
                </div>
              </div>
            </div>
          </div>
        </PageSheet>
      )}

      {/* PAGE 6: Security Deposit Receipt */}
      {show('receipt') && (
        <PageSheet pageNum="6" label="Security Deposit Receipt">
          <h3 className="text-center font-bold text-[16px] tracking-[0.14em] underline underline-offset-4 mb-2">
            RECEIPT
          </h3>

          <p>
            RECEIVED from the within-named Licensee{' '}
            <BoldVar highlight={highlightBold}>{m.licenseeFullName}</BoldVar>, a sum of{' '}
            <BoldVar highlight={highlightBold}>
              {m.depositDisplay} {m.depositWords}
            </BoldVar>{' '}
            by <BoldVar highlight={highlightBold}>{m.paymentModeLabel}</BoldVar>, Date{' '}
            <BoldVar highlight={highlightBold}>{m.receiptDateSlash}</BoldVar>, as a
            Security Deposit against the above said premises{' '}
            <BoldVar highlight={highlightBold}>{m.premisesFull}</BoldVar>
          </p>

          <p className="font-bold pt-1">
            The Rent will be paid{' '}
            {draft.rentPaymentTiming || 'after the completion of the month'}.
          </p>

          <div className="pt-8 flex justify-end">
            <div className="flex flex-col items-center text-center gap-1 min-w-[220px]">
              <p>I SAY RECEIVED</p>
              <p>
                <BoldVar highlight={highlightBold}>{m.depositDisplay}</BoldVar>
              </p>
              <p className="text-[12.5px]">
                <BoldVar highlight={highlightBold}>{m.depositWords}</BoldVar>
              </p>
              <div className="my-4 w-28 h-20 border border-dashed border-[#A8A29A] rounded-[2px] flex flex-col items-center justify-center text-[10px] text-[#77736D] leading-tight">
                <span>Affix Revenue</span>
                <span>Stamp &amp; Sign</span>
              </div>
              <p className="pt-1">
                <BoldVar highlight={highlightBold}>{m.licensorFullName}</BoldVar>
              </p>
            </div>
          </div>

          <div className="pt-6 flex flex-col gap-3">
            <p className="font-bold">Witness:-</p>
            <p>
              1) MR./MS.{' '}
              {draft.receiptWitness1Name.trim() ? (
                <BoldVar highlight={highlightBold}>{draft.receiptWitness1Name.trim()}</BoldVar>
              ) : (
                <span className="inline-block w-48 border-b border-[#57534E]" />
              )}
            </p>
            <p>
              2) MR./MS.{' '}
              {draft.receiptWitness2Name.trim() ? (
                <BoldVar highlight={highlightBold}>{draft.receiptWitness2Name.trim()}</BoldVar>
              ) : (
                <span className="inline-block w-48 border-b border-[#57534E]" />
              )}
            </p>
          </div>
        </PageSheet>
      )}
    </div>
  );
};
