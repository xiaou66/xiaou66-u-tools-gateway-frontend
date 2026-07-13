/**
 * 系统审计清空确认。
 *
 * 清空是不可逆高风险操作，必须在 AlertDialog 内再次输入当前密码；确认按钮
 * 在密码为空时不可用，MCP 审计的独立边界同时在确认文案中明确。
 */
import { useEffect, useState } from 'react'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/components/ui/alert-dialog'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'

/** 系统审计清空确认属性。 */
export type SystemAuditClearDialogProps = {
  /** 是否打开。 */
  open: boolean
  /** 当前提交错误。 */
  error: string
  /** 关闭或打开确认。 */
  onOpenChange: (open: boolean) => void
  /** 提交当前密码。 */
  onConfirm: (currentPassword: string) => Promise<void>
}

/** 渲染带当前密码二次认证的清空确认。 */
export function SystemAuditClearDialog({ open, error, onOpenChange, onConfirm }: SystemAuditClearDialogProps) {
  const [currentPassword, setCurrentPassword] = useState('')
  useEffect(() => { if (open) setCurrentPassword('') }, [open])
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>清空系统审计？</AlertDialogTitle><AlertDialogDescription>历史系统审计将被删除并保留一条新的清空事件。该操作不会清空 MCP 审计。</AlertDialogDescription></AlertDialogHeader>{error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}<FieldGroup><Field><FieldLabel htmlFor="audit-current-password">当前密码</FieldLabel><Input id="audit-current-password" type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /><FieldDescription>用于确认当前超级管理员身份。</FieldDescription></Field></FieldGroup><AlertDialogFooter><AlertDialogCancel>取消</AlertDialogCancel><AlertDialogAction variant="destructive" disabled={!currentPassword} onClick={(event) => { event.preventDefault(); void onConfirm(currentPassword) }}>确认清空</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  )
}
