// @ts-nocheck

import {Text} from 'react-email';
import * as React from 'react';
import Layout, {FOOTER_INTENDED_RECIPIENT, FOOTER_TEXT} from './_components/Layout';
import PuHeading from './_components/puHeading';
import PuText from './_components/puText';
import PuHr from './_components/puHr';

export const ApiTokenCreated = () => {
  return (
    <Layout>
      <PuHeading>New API token</PuHeading>
      <PuText>
        Hello <span th:text="${name}">Placeholder name</span>,
      </PuText>
      <PuText>
        A new API token was created for your account on <strong>poweruptime</strong>. If you created
        it, no further action is needed.
      </PuText>
      <PuText>
        Name: <strong th:text="${tokenName}">Placeholder token</strong>
        <br />
        Team: <strong th:text="${teamName}">Placeholder team</strong>
        <br />
        Permissions: <strong th:text="${scopes}">monitor:read</strong>
        <br />
        Expires: <strong th:text="${expiresAt}">never</strong>
      </PuText>
      <PuHr />
      <Text className={FOOTER_TEXT}>
        This notification was sent to{' '}
        <span th:text="${email}" className={FOOTER_INTENDED_RECIPIENT}>
          Placeholder email
        </span>
        .
        <br />
        If you did not create this token, revoke it in your profile and change your password
        immediately.
      </Text>
    </Layout>
  );
};

export default ApiTokenCreated;
