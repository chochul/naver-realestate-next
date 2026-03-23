'use client';

import { useState } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (token: string, cookies: string) => Promise<void>;
}

export default function AuthModal({ open, onClose, onSave }: Props) {
  const [token, setToken] = useState('');
  const [cookies, setCookies] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(token, cookies);
      onClose();
    } catch {
      alert('저장 실패');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`modal-overlay${open ? ' visible' : ''}`} onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>인증 설정</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="modal-hint">
            네이버 부동산에 로그인 후 개발자 도구(F12) → Network 탭에서<br />
            아무 API 요청 선택 → Headers → Authorization 값과 Cookie 값을 복사하세요.
          </div>
          <div className="modal-field">
            <label>Bearer Token (Authorization 헤더 값)</label>
            <textarea
              className="modal-textarea"
              value={token}
              onChange={e => setToken(e.target.value)}
              rows={3}
              placeholder="Bearer eyJhbGciO... 또는 eyJhbGciO... 형태"
            />
          </div>
          <div className="modal-field">
            <label>Cookie 값</label>
            <textarea
              className="modal-textarea"
              value={cookies}
              onChange={e => setCookies(e.target.value)}
              rows={4}
              placeholder="NNB=...; nid_aut=...; ..."
            />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>취소</button>
          <button className="btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? '저장중...' : '저장'}
          </button>
        </div>
      </div>
    </div>
  );
}
