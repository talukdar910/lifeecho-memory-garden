import * as React from 'react'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Text,
} from '@react-email/components'

interface RecoveryEmailProps {
  siteName: string
  confirmationUrl: string
}

export const RecoveryEmail = ({
  siteName,
  confirmationUrl,
}: RecoveryEmailProps) => (
  <Html lang="en" dir="ltr">
    <Head>
      <style>{darkModeCss}</style>
    </Head>
    <Preview>Reset your password for {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Reset your password</Heading>
        <Text style={text}>
          We received a request to reset your password for {siteName}. Click
          the button below to choose a new password.
        </Text>
        <Button className="dm-btn" style={button} href={confirmationUrl}>
          Reset Password
        </Button>
        <Text style={footer}>
          If you didn't request a password reset, you can safely ignore this
          email. Your password will not be changed.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default RecoveryEmail

const main = { backgroundColor: '#ffffff', fontFamily: "Georgia, 'Times New Roman', serif" }
const container = { padding: '32px 28px', borderTop: '3px solid #cdb98f' }
const h1 = {
  fontSize: '26px',
  fontWeight: 'normal' as const,
  color: '#1a1815',
  margin: '0 0 20px',
}
const text = {
  fontSize: '16px',
  color: '#4f4a42',
  lineHeight: '1.6',
  margin: '0 0 25px',
}
const button = {
  backgroundColor: '#171512',
  color: '#e3d3ae',
  fontSize: '15px',
  border: '1px solid #cdb98f',
  borderRadius: '14px',
  padding: '13px 24px',
  textDecoration: 'none',
}
const footer = { fontSize: '12px', color: '#8c857a', margin: '30px 0 0' }
// Rendered as a text child, which React may HTML-escape: keep this CSS free of >, &, and quotes.
const darkModeCss = `
  @media (prefers-color-scheme: dark) {
    .dm-btn { background-color: #e3d3ae !important; color: #171512 !important; }
  }
  [data-ogsc] .dm-btn { background-color: #e3d3ae !important; color: #171512 !important; }
  [data-ogsb] .dm-btn { background-color: #e3d3ae !important; color: #171512 !important; }
`
