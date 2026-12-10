import { Band, H2, Reveal } from './ui';
import { REVISION_POLICY as policy, revisionPrice } from './revisionPolicy';
import './revisionPolicy.css';

export function RevisionPolicy() {
  return (
    <Band id="revision-policy" alt pad="clamp(48px, 6vw, 80px) 0">
      <div className="st-revision">
        <Reveal><H2 en={policy.en}>{policy.title}</H2>
          <p className="st-revision-lead">{policy.lead}</p>
        </Reveal>
        <Reveal>
          <p className="st-revision-free">{policy.freeLabel}</p>
          <div className="st-revision-grid" aria-label="AI映像制作の追加修正料金">
            {policy.tiers.map(tier => (
              <article className="st-revision-tier" key={tier.id}>
                <div className="st-revision-heading">
                  <p className="st-revision-en">{tier.en}</p>
                  <h3 className="st-serif">{tier.name}</h3>
                </div>
                <p className="st-revision-amount st-serif">{revisionPrice(tier)}<span>{policy.taxLabel}</span></p>
                <p className="st-revision-scope">{tier.description}</p>
              </article>
            ))}
          </div>
          <div className="st-revision-remake">
            <h3>{policy.remake.title}</h3>
            <p>{policy.remake.description}</p>
            <p>{policy.remake.majorChangeGuide}</p>
          </div>
          <p className="st-revision-note">{policy.clauses.find(item => item.id === 'paidApproval')!.body}</p>
          <details className="st-revision-details">
            <summary>修正対応の規定を確認する</summary>
            <dl>{policy.clauses.map(item => <div key={item.id}><dt>{item.title}</dt><dd>{item.body}</dd></div>)}</dl>
          </details>
          <p className="st-revision-note">{policy.clauses.find(item => item.id === 'existingContracts')!.body}</p>
        </Reveal>
      </div>
    </Band>
  );
}
