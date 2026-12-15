export function AbstractBrief({ loading = false }: { loading?: boolean }) {
  return <div className={'abstract-brief ' + (loading ? 'abstract-brief-loading' : '')} aria-hidden="true">
    <div className="abstract-orbit abstract-orbit-pink" />
    <div className="abstract-orbit abstract-orbit-cyan" />
    <div className="abstract-document">
      <div className="abstract-block abstract-top"><i /><i /></div>
      <div className="abstract-block abstract-hero"><i /><i /><i /></div>
      <div className="abstract-columns">
        <div className="abstract-block abstract-stack"><i /><i /><i /></div>
        <div className="abstract-block abstract-stack abstract-stack-cyan"><i /><i /><i /></div>
      </div>
      <div className="abstract-block abstract-footer"><i /><i /></div>
    </div>
  </div>
}
