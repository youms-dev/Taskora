"use client";

import { Component } from "@/components/component";
import { APP_EMAIL, APP_NAME, DEVELOPER_EMAIL, DEVELOPER_NAME, DEVELOPER_PHONE } from "@/constants/app";
import { useTheme } from "@/hooks/use-theme";
import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FaChevronUp } from "react-icons/fa";
import { FaMoon, FaSun } from "react-icons/fa6";

export default function Home() {
  const navRef = useRef<HTMLElement>(null);
  const { t, i18n } = useTranslation();
  const { theme, setTheme } = useTheme();
  const date = useMemo(() => new Date(), []);
  const params = useSearchParams();
  const language = params.get("language");
  const policyRef = useRef<HTMLDivElement>(null);
  const termsRef = useRef<HTMLDivElement>(null);
  const timeout = useRef<ReturnType<typeof setTimeout>>(null);
  const [active, setActive] = useState<1 | 2>(1);
  const [visible, setVisible] = useState<boolean>(false);
  const visibleTimeout = useRef<ReturnType<typeof setTimeout>>(null);

  const ThemeIcon = useCallback(({ className }: { className: string; }) => {
    if (theme == "dark") {
      return <FaMoon className={className} />
    }

    return <FaSun className={className} />
  }, [theme]);

  const privacyPolicy = useMemo(() => {
    if (i18n.language == "fr") {
      return ([
        {
          title: "1. Introduction",
          content: `Bienvenue sur ${APP_NAME}.\n\nTaskora est une application de gestion personnelle conçue pour aider les utilisateurs à organiser leurs activités quotidiennes, gérer leurs tâches, planifier leurs événements et recevoir des rappels.\n\nLa protection de votre vie privée et de vos données personnelles constitue une priorité ${APP_NAME}.\n\nLa présente politique de confidentialité explique quelles données personnelles, comment nous collectons, nous les utilisons, où elles sont stockées, avec qui elles peuvent être partagées et quels sont vos droits concernant ces informations.\n\nEn utilisant ${APP_NAME}, vous reconnaissez avoir pris connaissance de cette politique de confidentialité.`
        },
        {
          title: "2. Responsable du traitement",
          content: `Le responsable du traitement des données personnelles collectées dans le cadre de l'utilisation de ${APP_NAME} est :\n\nNom : Youmbi Le-duc\nAdresse électronique : youmsdeveloper@gmail.com\nTéléphone : ${DEVELOPER_PHONE}.\n\nPour toute question relative à la protection de vos données personnelles ou pour exercer vos droits, vous pouvez nous contacter à l'adresse électronique indiquée ci-dessus.`
        },
        {
          title: "3. Données personnelles collectées",
          content: `${APP_NAME} collecte et traite uniquement les données nécessaires à son fonctionnement, à la fourniture de ses fonctionnalités et à la sécurité de ses services.\n\n3.1. Données relatives au compte utilisateur\n\nLors de la création et de l'utilisation de votre compte, nous pouvons collecter :\n- Votre adresse électronique ;\n- Votre nom ou nom d'utilisateur ;\n- Votre mot de passe sous forme protégée lorsqu'une authentification par mot de passe est utilisée ;\n- Votre identifiant utilisateur ;\n- Les informations relatives à vos sessions de connexion ;\n- Les identifiants techniques associés à vos appareils.\n\nCes informations permettent notamment de créer votre compte, de vous authentifier, de gérer vos sessions et de sécuriser l'accès à votre espace personnel.\n\n3.2. Données relatives aux tâches et aux événements\n\nTaskora traite les informations que vous saisissez volontairement dans l'application, notamment :\n- Le titre et la description des tâches ;\n- Les dates et heures de début et de fin ;\n- Les dates d'échéance ;\n- Les événements et leurs informations associées ;\n- Les dossiers utilisés pour organiser vos tâches ;\n- Les paramètres de rappel ;\n- Les préférences d'organisation ;\n- Les informations relatives à l'état et à l'archivage des tâches.\n\nCes informations constituent votre contenu personnel. Elles sont utilisées pour vous permettre de bénéficier des fonctionnalités de gestion et d'organisation proposées par ${APP_NAME}.\n\n3.3. Données relatives aux notifications\n\nPour assurer le fonctionnement des rappels, ${APP_NAME} peut traiter :\n- Vos préférences de notification ;\n- Les paramètres de rappel associés à vos tâches et événements ;\n- Les identifiants techniques des notifications programmées ;\n- Les informations nécessaires à la programmation, à la modification et à la suppression des notifications.\n\nCes données permettent notamment de vous avertir lorsqu'une tâche ou un événement approche.\n\n3.4. Données techniques et informations relatives aux appareils\n\nDans le cadre du fonctionnement et de la sécurisation de l'application, certaines informations techniques peuvent être traitées :\n- L'identifiant technique de votre appareil ;\n- Les identifiants de session ;\n- Le type d'appareil et son système d'exploitation ;\n- La version de l'application ;\n- Les informations techniques relatives aux connexions ;\n- Les journaux techniques nécessaires au diagnostic des erreurs et à la maintenance.\n\nCes informations permettent notamment d'assurer la compatibilité, la stabilité et la sécurité de ${APP_NAME}.`
        },
        {
          title: "4. Utilisation des données personnelles",
          content: `Les données personnelles collectées sont utilisées pour les finalités suivantes :\n\n4.1. Gestion des comptes\n- Créer et administrer les comptes utilisateurs ;\n- Permettre l'authentification ;\n- Gérer les sessions et les appareils associés ;\n- Faciliter la récupération et la sécurisation des comptes.\n\n4.2. Fourniture des fonctionnalités\n- Créer, consulter, modifier et supprimer des tâches ;\n- Organiser les événements ;\n- Gérer les dossiers ;\n- Programmer et gérer les rappels ;\n- Permettre l'utilisation des fonctionnalités de l'application.\n\n4.3. Synchronisation des données\n- Synchroniser les informations entre les appareils associés à un même compte ;\n- Mettre à jour les données entre le stockage local et les serveurs ;\n- Permettre la récupération des données après une reconnexion à Internet ;\n- Maintenir la cohérence des informations synchronisées.\n\n4.4. Sécurité\n- Détecter les activités inhabituelles ;\n- Prévenir les accès non autorisés ;\n- Gérer les sessions ;\n- Protéger les comptes et les données personnelles.\n\n4.5. Maintenance et amélioration\n- Diagnostiquer les erreurs techniques ;\n- Améliorer la stabilité de l'application ;\n- Corriger les dysfonctionnements ;\n- Améliorer les performances des services.\n\nNous ne vendons pas vos données personnelles et ne les utilisons pas à des fins de publicité comportementale.`
        },
        {
          title: "5. Stockage des données",
          content: `${APP_NAME} utilise un système de stockage local et distant afin de permettre son fonctionnement, y compris lorsque l'utilisateur ne dispose pas d'une connexion Internet.\n\n5.1. Stockage local\n\nCertaines données sont conservées directement sur votre appareil, notamment dans une base de données locale.\n\nCe stockage permet notamment :\n- D'accéder à vos tâches et événements sans connexion Internet ;\n- De consulter et modifier certaines informations hors ligne ;\n- De programmer des notifications locales ;\n- De conserver les informations nécessaires au fonctionnement de l'application.\n\nCertaines informations sensibles liées à l'authentification et au verrouillage local peuvent également être conservées dans le stockage sécurisé fourni par le système d'exploitation de votre appareil.\n\n5.2. Stockage distant\n\nCertaines données sont transmises à nos serveurs afin de permettre notamment :\n- La gestion de votre compte ;\n- La synchronisation entre plusieurs appareils ;\n- La sauvegarde des informations nécessaires au fonctionnement du service ;\n- La gestion des sessions et des opérations d'authentification.\n\nLes infrastructures techniques utilisées pour ces opérations peuvent inclure des services d'hébergement, de stockage et de gestion de bases de données fournis par des prestataires spécialisés.\n\n5.3. Fonctionnement hors ligne\n\nL'utilisation de ${APP_NAME} ne nécessite pas une connexion permanente à Internet.\n\nLorsque vous êtes hors ligne, certaines opérations peuvent être réalisées directement sur votre appareil.\n\nLes modifications nécessitant une synchronisation avec les serveurs sont transmises lorsque votre appareil retrouve une connexion Internet et que les conditions de synchronisation sont réunies.`
        },
        {
          title: "6. Notifications",
          content: `${APP_NAME} utilise les notifications pour vous permettre de suivre vos tâches et vos événements.\n\nLes notifications peuvent notamment être programmées localement sur votre appareil à partir des informations et des préférences que vous avez définies.\n\nLorsque des services de notification à distance sont utilisés, certaines informations techniques nécessaires à leur acheminement peuvent être transmises aux fournisseurs concernés.\n\nVous pouvez gérer les autorisations de notification dans les paramètres de votre appareil.\n\nLa désactivation des notifications n'entraîne pas nécessairement la suppression de vos tâches, événements ou autres données personnelles.`
        },
        {
          title: "7. Partage des données avec des tiers",
          content: `${APP_NAME} ne vend, ne loue et ne commercialise pas les données personnelles des utilisateurs.\n\nCertaines données peuvent toutefois être accessibles à des prestataires techniques lorsque cela est nécessaire à la fourniture du service.\n\nCes prestataires peuvent intervenir dans les domaines suivants :\n- Hébergement et infrastructure serveur ;\n- Stockage et gestion des bases de données ;\n- Authentification et gestion des sessions ;\n- Synchronisation des données ;\n- Acheminement des notifications ;\n- Envoi de communications électroniques nécessaires au fonctionnement du service.\n\nCes prestataires sont autorisés à traiter les données uniquement dans la mesure nécessaire à l'exécution des services qui leur sont confiés et conformément aux obligations applicables.\n\nNous ne partageons pas vos tâches, événements ou informations personnelles avec des tiers à des fins commerciales ou publicitaires.\n\nDes données peuvent également être communiquées lorsque cela est nécessaire pour respecter une obligation légale ou répondre à une demande valable d'une autorité compétente.`
        },
        {
          title: "8. Transfert international des données",
          content: `Certains prestataires techniques utilisés par ${APP_NAME} peuvent exploiter leurs infrastructures dans des pays autres que votre pays de résidence.\n\nDans ce contexte, certaines données personnelles peuvent être hébergées ou traitées en dehors de votre pays de résidence.\n\nLorsque de tels transferts ont lieu, nous veillons à ce qu'ils soient effectués conformément aux exigences légales applicables et à ce que des mesures appropriées de protection des données soient mises en place.`
        },
        {
          title: "9. Conservation des données",
          content: `Nous conservons les données personnelles uniquement pendant la durée nécessaire aux finalités pour lesquelles elles ont été collectées.\n\nEn règle générale :\n- Les données du compte sont conservées tant que le compte reste actif ;\n- Les tâches, événements et autres contenus personnels sont conservés tant qu'ils sont nécessaires à la fourniture du service ou jusqu'à leur suppression ;\n- Les informations techniques et les journaux sont conservés pendant la durée nécessaire aux opérations de maintenance, de sécurité et de diagnostic ;\n- Les informations relatives aux sessions sont conservées pendant la durée nécessaire à leur gestion et à leur sécurisation.`
        },
        {
          title: "10. Suppression du compte et des données",
          content: `Vous pouvez demander la suppression de votre compte ${APP_NAME} ainsi que des données personnelles qui lui sont associées.\n\nPour effectuer cette demande, vous pouvez nous contacter à :\n\n${APP_EMAIL}\n\nNous pouvons vous demander des informations raisonnables permettant de vérifier que vous êtes bien à l'origine de la demande.\n\nAprès validation de la demande :\n- Votre compte est supprimé ;\n- Les données personnelles associées à votre compte sont supprimées des systèmes actifs ;\n- Les tâches, événements et autres contenus associés au compte sont supprimés ;\n- Les informations relatives aux sessions et aux appareils associés sont supprimées lorsque cela est applicable.\n\nCertaines informations peuvent néanmoins être conservées lorsque leur conservation est imposée par une obligation légale ou lorsqu'elle est strictement nécessaire à la constatation, à l'exercice ou à la défense de droits en justice.\n\nLes données présentes dans les sauvegardes techniques peuvent être soumises à des délais de purge spécifiques.\n\nImportant : La désinstallation de ${APP_NAME} ne constitue pas une demande de suppression du compte. Elle ne supprime donc pas automatiquement les données conservées sur nos serveurs.\n\nSi vous souhaitez supprimer définitivement votre compte et les données associées, vous devez effectuer une demande de suppression.`
        },
        {
          title: "11. Sécurité des données",
          content: `Nous mettons en œuvre des mesures techniques et organisationnelles destinées à protéger les données personnelles contre :\n- Les accès non autorisés ;\n- La divulgation non autorisée ;\n- La modification frauduleuse ;\n- La perte accidentelle ;\n- La destruction ou l'altération non autorisée.\n\nCes mesures peuvent notamment comprendre :\n- L'authentification des utilisateurs ;\n- La gestion sécurisée des sessions ;\n- L'utilisation de connexions sécurisées pour les échanges avec les serveurs ;\n- La protection des informations d'authentification ;\n- Le stockage sécurisé de certaines informations sensibles sur les appareils ;\n- La limitation des accès aux infrastructures et aux données.\n\nTaskora propose également des fonctionnalités de protection locale, notamment le verrouillage de l'application par code PIN et, lorsque disponible, l'authentification biométrique ou système.\n\nCes mécanismes contribuent à renforcer la protection de l'accès à l'application.\n\nToutefois, aucun système informatique ne peut garantir une sécurité absolue. Nous nous efforçons de maintenir un niveau de protection adapté à la nature des données traitées et aux risques associés.`
        },
        {
          title: "12. Services et applications tiers",
          content: `${APP_NAME} peut dépendre de services techniques externes nécessaires à son fonctionnement.\n\nCes services peuvent disposer de leurs propres politiques de confidentialité et conditions d'utilisation.\n\nLe traitement des données effectué directement par ces prestataires dans le cadre de leurs propres activités est soumis à leurs conditions et politiques respectives.\n\nNous vous invitons à consulter les politiques de confidentialité des prestataires concernés lorsque cela est pertinent.`
        },
        {
          title: "13. Modifications de la politique de confidentialité",
          content: `Nous pouvons modifier la présente politique de confidentialité afin de tenir compte :\n- De l'évolution des fonctionnalités de ${APP_NAME} ;\n- Des modifications de notre architecture technique ;\n- De l'intégration de nouveaux services ;\n- Des évolutions législatives et réglementaires ;\n- Des améliorations apportées à nos pratiques de protection des données.\n\nEn cas de modification importante, nous pourrons informer les utilisateurs par l'intermédiaire de l'application ou par tout autre moyen de communication approprié.\n\nLa date de dernière mise à jour figurant en haut de cette page indique la version actuellement applicable.\n\nNous vous encourageons à consulter régulièrement cette politique.`
        },
        {
          title: "14. Contact",
          content: `Pour toute question, demande d'information, réclamation ou demande relative au traitement de vos données personnelles, vous pouvez contacter l'éditeur de ${APP_NAME} :\n\n${DEVELOPER_NAME}\n\nAdresse électronique : ${APP_EMAIL}\nTéléphone : ${DEVELOPER_PHONE}\n\nNous nous engageons à examiner les demandes relatives à la protection des données personnelles avec attention et dans le respect de la législation applicable.`
        }
      ]);
    }
    return ([
      {
        title: "1. Introduction",
        content: `Welcome to ${APP_NAME}.\n\nTaskora is a personal management application designed to help users organize their daily activities, manage their tasks, plan their events, and receive reminders.\n\nProtecting your privacy and personal data is a priority for ${APP_NAME}.\n\nThis Privacy Policy explains what personal data we collect, how we use it, where it is stored, with whom it may be shared, and what rights you have regarding this information.\n\nBy using ${APP_NAME}, you acknowledge that you have read this Privacy Policy.`
      },
      {
        title: "2. Data Controller",
        content: `The data controller responsible for processing personal data collected in connection with your use of ${APP_NAME} is:\n\nName: Youmbi Le-duc\nEmail address: youmsdeveloper@gmail.com\nPhone: ${DEVELOPER_PHONE}.\n\nFor any questions regarding the protection of your personal data or to exercise your rights, you can contact us using the email address provided above.`
      },
      {
        title: "3. Personal Data We Collect",
        content: `${APP_NAME} only collects and processes data necessary for its operation, the provision of its features, and the security of its services.\n\n3.1. User Account Information\n\nWhen you create and use your account, we may collect:\n- Your email address;\n- Your name or username;\n- Your password in a protected form when password-based authentication is used;\n- Your user ID;\n- Information related to your login sessions;\n- Technical identifiers associated with your devices.\n\nThis information is used, among other things, to create your account, authenticate you, manage your sessions, and secure access to your personal space.\n\n3.2. Task and Event Information\n\nTaskora processes information that you voluntarily enter into the application, including:\n- Task titles and descriptions;\n- Start and end dates and times;\n- Due dates;\n- Events and their associated information;\n- Folders used to organize your tasks;\n- Reminder settings;\n- Organizational preferences;\n- Information regarding task status and archiving.\n\nThis information constitutes your personal content. It is used to provide you with the management and organizational features offered by ${APP_NAME}.\n\n3.3. Notification Information\n\nTo ensure that reminders work properly, ${APP_NAME} may process:\n- Your notification preferences;\n- Reminder settings associated with your tasks and events;\n- Technical identifiers for scheduled notifications;\n- Information necessary to schedule, modify, and delete notifications.\n\nThis data allows us, among other things, to notify you when a task or event is approaching.\n\n3.4. Technical Data and Device Information\n\nAs part of the operation and security of the application, certain technical information may be processed:\n- Your device's technical identifier;\n- Session identifiers;\n- Your device type and operating system;\n- The application version;\n- Technical information related to connections;\n- Technical logs necessary for error diagnosis and maintenance.\n\nThis information helps ensure the compatibility, stability, and security of ${APP_NAME}.`
      },
      {
        title: "4. How We Use Personal Data",
        content: `The personal data collected is used for the following purposes:\n\n4.1. Account Management\n- Creating and managing user accounts;\n- Enabling authentication;\n- Managing sessions and associated devices;\n- Facilitating account recovery and security.\n\n4.2. Providing Features\n- Creating, viewing, editing, and deleting tasks;\n- Organizing events;\n- Managing folders;\n- Scheduling and managing reminders;\n- Enabling the use of the application's features.\n\n4.3. Data Synchronization\n- Synchronizing information between devices associated with the same account;\n- Updating data between local storage and servers;\n- Allowing data to be retrieved after reconnecting to the Internet;\n- Maintaining the consistency of synchronized information.\n\n4.4. Security\n- Detecting unusual activity;\n- Preventing unauthorized access;\n- Managing sessions;\n- Protecting accounts and personal data.\n\n4.5. Maintenance and Improvement\n- Diagnosing technical errors;\n- Improving application stability;\n- Fixing malfunctions;\n- Improving service performance.\n\nWe do not sell your personal data or use it for behavioral advertising purposes.`
      },
      {
        title: "5. Data Storage",
        content: `${APP_NAME} uses both local and remote storage to ensure that it works, including when users do not have an Internet connection.\n\n5.1. Local Storage\n\nSome data is stored directly on your device, including in a local database.\n\nThis storage allows you to:\n- Access your tasks and events without an Internet connection;\n- View and modify certain information offline;\n- Schedule local notifications;\n- Retain information necessary for the application to function.\n\nCertain sensitive information related to authentication and local app locking may also be stored in the secure storage provided by your device's operating system.\n\n5.2. Remote Storage\n\nCertain data is transmitted to our servers to enable, among other things:\n- Account management;\n- Synchronization across multiple devices;\n- Backup of information necessary for the service to function;\n- Management of sessions and authentication operations.\n\nThe technical infrastructure used for these operations may include hosting, storage, and database management services provided by specialized service providers.\n\n5.3. Offline Functionality\n\nUsing ${APP_NAME} does not require a permanent Internet connection.\n\nWhen you are offline, certain operations can be performed directly on your device.\n\nChanges that require synchronization with our servers are transmitted when your device regains an Internet connection and the synchronization requirements are met.`
      },
      {
        title: "6. Notifications",
        content: `${APP_NAME} uses notifications to help you keep track of your tasks and events.\n\nNotifications may be scheduled locally on your device based on the information and preferences you have configured.\n\nWhen remote notification services are used, certain technical information necessary for delivering notifications may be transmitted to the relevant providers.\n\nYou can manage notification permissions in your device settings.\n\nDisabling notifications does not necessarily result in the deletion of your tasks, events, or other personal data.`
      },
      {
        title: "7. Sharing Data with Third Parties",
        content: `${APP_NAME} does not sell, rent, or otherwise commercially distribute users' personal data.\n\nHowever, certain data may be accessible to technical service providers when necessary to provide the service.\n\nThese providers may operate in the following areas:\n- Hosting and server infrastructure;\n- Database storage and management;\n- Authentication and session management;\n- Data synchronization;\n- Notification delivery;\n- Sending electronic communications necessary for the operation of the service.\n\nThese providers are authorized to process data only to the extent necessary to perform the services entrusted to them and in accordance with applicable obligations.\n\nWe do not share your tasks, events, or personal information with third parties for commercial or advertising purposes.\n\nData may also be disclosed when necessary to comply with a legal obligation or respond to a valid request from a competent authority.`
      },
      {
        title: "8. International Data Transfers",
        content: `Some technical service providers used by ${APP_NAME} may operate their infrastructure in countries other than your country of residence.\n\nIn this context, certain personal data may be hosted or processed outside your country of residence.\n\nWhen such transfers occur, we ensure that they are carried out in accordance with applicable legal requirements and that appropriate data protection measures are implemented.`
      },
      {
        title: "9. Data Retention",
        content: `We retain personal data only for as long as necessary to fulfill the purposes for which it was collected.\n\nAs a general rule:\n- Account data is retained for as long as the account remains active;\n- Tasks, events, and other personal content are retained for as long as they are necessary to provide the service or until they are deleted;\n- Technical information and logs are retained for as long as necessary for maintenance, security, and diagnostic operations;\n- Session information is retained for as long as necessary to manage and secure sessions.`
      },
      {
        title: "10. Account and Data Deletion",
        content: `You can request the deletion of your ${APP_NAME} account and the personal data associated with it.\n\nTo make this request, you can contact us at:\n\n${APP_EMAIL}\n\nWe may ask you for reasonable information to verify that you are the person making the request.\n\nOnce your request has been approved:\n- Your account will be deleted;\n- Personal data associated with your account will be deleted from active systems;\n- Tasks, events, and other content associated with your account will be deleted;\n- Information related to sessions and associated devices will be deleted where applicable.\n\nHowever, certain information may be retained when its retention is required by a legal obligation or when it is strictly necessary for the establishment, exercise, or defense of legal claims.\n\nData contained in technical backups may be subject to specific deletion schedules.\n\nImportant: Uninstalling ${APP_NAME} does not constitute a request to delete your account. Therefore, it does not automatically delete data stored on our servers.\n\nIf you wish to permanently delete your account and its associated data, you must submit a deletion request.`
      },
      {
        title: "11. Data Security",
        content: `We implement technical and organizational measures designed to protect personal data against:\n- Unauthorized access;\n- Unauthorized disclosure;\n- Fraudulent modification;\n- Accidental loss;\n- Unauthorized destruction or alteration.\n\nThese measures may include:\n- User authentication;\n- Secure session management;\n- The use of secure connections for communications with our servers;\n- Protection of authentication information;\n- Secure storage of certain sensitive information on devices;\n- Restricted access to infrastructure and data.\n\nTaskora also offers local protection features, including application locking with a PIN code and, where available, biometric or system authentication.\n\nThese mechanisms help strengthen the protection of access to the application.\n\nHowever, no computer system can guarantee absolute security. We strive to maintain a level of protection appropriate to the nature of the data processed and the associated risks.`
      },
      {
        title: "12. Third-Party Services and Applications",
        content: `${APP_NAME} may rely on external technical services necessary for its operation.\n\nThese services may have their own privacy policies and terms of use.\n\nData processing carried out directly by these providers as part of their own activities is subject to their respective terms and policies.\n\nWe encourage you to review the privacy policies of the relevant providers whenever appropriate.`
      },
      {
        title: "13. Changes to This Privacy Policy",
        content: `We may modify this Privacy Policy to reflect:\n- Changes to the features of ${APP_NAME};\n- Changes to our technical architecture;\n- The integration of new services;\n- Changes in laws and regulations;\n- Improvements to our data protection practices.\n\nIn the event of significant changes, we may notify users through the application or by any other appropriate means of communication.\n\nThe last updated date displayed at the top of this page indicates the version currently in effect.\n\nWe encourage you to review this policy regularly.`
      },
      {
        title: "14. Contact",
        content: `For any questions, requests for information, complaints, or inquiries regarding the processing of your personal data, you can contact the publisher of ${APP_NAME}:\n\n${DEVELOPER_NAME}\n\nEmail address: ${APP_EMAIL}\nPhone: ${DEVELOPER_PHONE}\n\nWe are committed to carefully reviewing requests relating to the protection of personal data and handling them in accordance with applicable laws.`
      }
    ]);
  }, [i18n.language]);

  const terms = useMemo(() => {
    if (i18n.language == "fr") {
      return ([
        {
          title: "1. Introduction",
          content: `Les présentes Conditions d'utilisation définissent les règles et les modalités d'accès à ${APP_NAME} et de son utilisation.\n\n${APP_NAME} est une application de gestion personnelle conçue pour vous aider à organiser vos activités quotidiennes, gérer vos tâches, planifier vos événements et recevoir des rappels.\n\nEn créant un compte, en accédant à l'application ou en utilisant ses fonctionnalités, vous reconnaissez avoir lu, compris et accepté les présentes Conditions d'utilisation.\n\nSi vous n'acceptez pas ces conditions, vous devez cesser d'utiliser l'application.`
        },
        {
          title: "2. Définitions",
          content: `Dans les présentes Conditions d'utilisation, les termes suivants ont la signification indiquée ci-dessous :\n\nApplication : désigne ${APP_NAME}, ainsi que l'ensemble de ses fonctionnalités et services associés.\n\nÉditeur : désigne la personne responsable du développement, de la publication et de la gestion de ${APP_NAME}.\n\nUtilisateur : désigne toute personne physique qui accède à l'application ou utilise ses fonctionnalités.\n\nCompte : désigne l'espace personnel créé par un utilisateur afin d'accéder aux fonctionnalités nécessitant une authentification.\n\nContenu utilisateur : désigne l'ensemble des informations et contenus saisis, créés ou enregistrés par l'utilisateur dans l'application, notamment les tâches, événements et descriptions.\n\nServices : désigne les fonctionnalités proposées par ${APP_NAME}, notamment la gestion des tâches, des événements, des rappels et la synchronisation des données.`
        },
        {
          title: "3. Accès à l'application",
          content: `L'accès à ${APP_NAME} nécessite un appareil compatible et une version du système d'exploitation prise en charge par l'application.\n\nCertaines fonctionnalités peuvent nécessiter une connexion Internet, notamment la création d'un compte, l'authentification, la synchronisation des données et certaines opérations liées à la gestion du compte.\n\nD'autres fonctionnalités peuvent être utilisées sans connexion Internet, dans les limites prévues par l'application.\n\nL'utilisateur est responsable de disposer des équipements, logiciels et moyens de connexion nécessaires à l'utilisation de l'application.\n\nL'éditeur se réserve le droit de faire évoluer les exigences techniques de l'application afin d'en assurer le bon fonctionnement et la sécurité.`
        },
        {
          title: "4. Création et gestion du compte",
          content: `Certaines fonctionnalités de ${APP_NAME} nécessitent la création d'un compte utilisateur.\n\nLors de l'inscription, vous vous engagez à fournir des informations exactes, complètes et à jour.\n\nVous êtes responsable :\n- De l'exactitude des informations associées à votre compte ;\n- De la confidentialité de vos identifiants de connexion ;\n- De toute activité réalisée à partir de votre compte ;\n- De la mise à jour de vos informations lorsqu'elles deviennent obsolètes.\n\nVous devez nous informer dans les meilleurs délais si vous constatez une utilisation non autorisée de votre compte ou une situation susceptible de compromettre sa sécurité.\n\nL'éditeur se réserve le droit de prendre les mesures nécessaires pour protéger un compte lorsqu'une activité suspecte ou un risque de sécurité est identifié.`
        },
        {
          title: "5. Utilisation des fonctionnalités",
          content: `${APP_NAME} met à votre disposition plusieurs fonctionnalités destinées à faciliter votre organisation personnelle.\n\n5.1. Gestion des tâches\n\nVous pouvez notamment créer, consulter, modifier, organiser, archiver et supprimer vos tâches.\n\nVous pouvez également définir des informations associées à vos tâches, telles que des descriptions, des dates, des horaires et des paramètres de rappel.\n\n5.2. Gestion des événements\n\nL'application vous permet de créer et de gérer des événements afin de planifier vos activités.\n\nVous êtes responsable des informations que vous saisissez concernant vos événements, notamment leurs dates, horaires et descriptions.\n\n5.3. Organisation des contenus\n\nVous pouvez utiliser les fonctionnalités d'organisation disponibles dans l'application, notamment les dossiers, afin de structurer vos tâches et vos activités.\n\n5.4. Rappels et notifications\n\nVous pouvez configurer des rappels afin de recevoir des notifications relatives à vos tâches et événements.\n\nLe fonctionnement des notifications dépend notamment des autorisations accordées à l'application, des paramètres de votre appareil, de son système d'exploitation et, lorsque cela est nécessaire, de la disponibilité des services de notification.\n\nL'éditeur ne garantit pas la réception de chaque notification à une heure précise.\n\n5.5. Sécurité locale\n\nL'application peut proposer des fonctionnalités de protection locale, notamment le verrouillage par code PIN et l'authentification biométrique ou système lorsque cette fonctionnalité est disponible sur votre appareil.\n\nVous êtes responsable de la configuration et de la gestion de ces mécanismes de protection.`
        },
        {
          title: "6. Fonctionnement hors ligne et synchronisation",
          content: `${APP_NAME} permet d'utiliser certaines fonctionnalités sans connexion Internet.\n\nLes données nécessaires au fonctionnement hors ligne peuvent être conservées localement sur votre appareil.\n\nLorsque votre appareil retrouve une connexion Internet, certaines modifications peuvent être transmises aux serveurs afin de synchroniser les informations associées à votre compte.\n\nLa synchronisation dépend notamment :\n- De la disponibilité de votre connexion Internet ;\n- De l'accessibilité de nos serveurs ;\n- De l'état de votre session ;\n- Du bon fonctionnement des mécanismes de synchronisation.\n\nUne modification effectuée hors ligne peut ne pas être immédiatement disponible sur vos autres appareils.\n\nVous êtes invité à vérifier que vos données ont été correctement synchronisées avant de désinstaller l'application, de réinitialiser votre appareil ou d'effectuer toute opération susceptible d'entraîner la perte de données locales.\n\nL'éditeur ne peut garantir la récupération de données qui n'ont jamais été synchronisées avec ses serveurs ou qui ont été perdues à la suite d'une intervention sur votre appareil.`
        },
        {
          title: "7. Obligations et comportement de l'utilisateur",
          content: `En utilisant ${APP_NAME}, vous vous engagez à adopter un comportement conforme aux lois et réglementations applicables ainsi qu'aux présentes Conditions d'utilisation.\n\nVous vous engagez notamment à ne pas :\n- Utiliser l'application à des fins illégales ou frauduleuses ;\n- Tenter d'accéder sans autorisation aux comptes, données ou infrastructures de l'application ;\n- Perturber, compromettre ou tenter de contourner les mécanismes de sécurité de l'application ;\n- Introduire des logiciels malveillants ou tout autre élément susceptible de nuire au fonctionnement de l'application ;\n- Procéder à des opérations susceptibles de surcharger ou de perturber les serveurs ;\n- Exploiter, copier, modifier ou distribuer illicitement tout ou partie de l'application ;\n- Utiliser l'application d'une manière susceptible de porter atteinte aux droits de tiers.\n\nVous êtes seul responsable du contenu que vous saisissez, stockez ou gérez dans l'application.\n\nL'éditeur se réserve le droit de prendre les mesures appropriées en cas de violation des présentes conditions.`
        },
        {
          title: "8. Propriété intellectuelle",
          content: `${APP_NAME}, son interface, son identité visuelle, ses éléments graphiques, ses fonctionnalités, son code source, ses éléments de conception et ses contenus, à l'exception des contenus appartenant à des tiers ou aux utilisateurs, sont protégés par les règles applicables en matière de propriété intellectuelle.\n\nSauf autorisation préalable de l'éditeur ou disposition légale contraire, il est interdit de :\n- Reproduire ou distribuer tout ou partie de l'application ;\n- Modifier, adapter ou créer des œuvres dérivées à partir de l'application ;\n- Décompiler, désassembler ou tenter d'extraire le code source de l'application, sauf dans les limites autorisées par la loi ;\n- Utiliser les éléments distinctifs de l'application sans autorisation ;\n- Exploiter commercialement l'application ou ses composants sans autorisation.\n\nL'utilisation de ${APP_NAME} ne vous confère aucun droit de propriété sur l'application ou ses éléments.\n\nVous conservez vos droits sur les contenus personnels que vous créez et saisissez dans l'application.`
        },
        {
          title: "9. Données personnelles et confidentialité",
          content: `L'utilisation de ${APP_NAME} peut nécessiter le traitement de certaines données personnelles.\n\nCes traitements sont réalisés conformément à notre Politique de confidentialité, qui explique notamment les données collectées, leurs finalités, leurs modalités de stockage, les éventuels destinataires et les droits dont vous disposez.\n\nEn utilisant l'application, vous reconnaissez avoir été informé de l'existence de cette politique.\n\nLa Politique de confidentialité fait partie des documents encadrant l'utilisation de ${APP_NAME} et doit être consultée conjointement avec les présentes Conditions d'utilisation.`
        },
        {
          title: "10. Services tiers",
          content: `${APP_NAME} peut s'appuyer sur des services et infrastructures fournis par des prestataires tiers afin d'assurer certaines fonctionnalités.\n\nCes services peuvent notamment concerner :\n- L'hébergement et l'infrastructure serveur ;\n- Le stockage et la gestion des bases de données ;\n- L'authentification ;\n- La synchronisation des données ;\n- L'acheminement des notifications ;\n- L'envoi de communications électroniques.\n\nL'utilisation de certains services peut être soumise aux conditions et politiques propres à leurs fournisseurs.\n\nL'éditeur ne contrôle pas nécessairement l'ensemble des services tiers et ne peut garantir leur disponibilité ou leur fonctionnement continu.\n\nLes éventuelles relations contractuelles directes entre l'utilisateur et un prestataire tiers restent soumises aux conditions de ce dernier.`
        },
        {
          title: "11. Disponibilité et évolution du service",
          content: `L'éditeur s'efforce de maintenir ${APP_NAME} accessible et fonctionnel dans des conditions normales d'utilisation.\n\nToutefois, l'accès à l'application peut être temporairement interrompu ou limité, notamment en raison :\n- D'opérations de maintenance ;\n- De mises à jour techniques ;\n- De problèmes liés à l'hébergement ou à l'infrastructure ;\n- De défaillances des réseaux de communication ;\n- D'incidents de sécurité ;\n- De circonstances indépendantes de la volonté de l'éditeur.\n\nL'éditeur peut modifier, améliorer, ajouter ou supprimer certaines fonctionnalités afin de faire évoluer l'application.\n\nLorsque cela est raisonnablement possible, les modifications importantes susceptibles d'affecter l'utilisation du service pourront faire l'objet d'une communication aux utilisateurs.\n\nL'éditeur ne garantit pas que toutes les fonctionnalités resteront disponibles de manière permanente ou identique dans le temps.`
        },
        {
          title: "12. Mises à jour de l'application",
          content: `${APP_NAME} peut recevoir des mises à jour destinées à améliorer ses fonctionnalités, ses performances, sa compatibilité et sa sécurité.\n\nCertaines mises à jour peuvent être téléchargées automatiquement ou nécessiter une action de votre part.\n\nL'installation de certaines mises à jour peut être nécessaire pour continuer à utiliser certaines fonctionnalités ou bénéficier des dernières améliorations de sécurité.\n\nVous êtes invité à maintenir l'application à jour afin de bénéficier d'une expérience optimale et de limiter les risques liés à l'utilisation d'une version obsolète.\n\nL'éditeur ne peut garantir le fonctionnement optimal de l'application lorsque vous utilisez une version qui n'est plus prise en charge.`
        },
        {
          title: "13. Responsabilité et limitations",
          content: `L'application est fournie dans le but de faciliter votre organisation personnelle. Elle constitue un outil d'assistance et ne remplace pas votre propre jugement ou vos vérifications.\n\nVous restez responsable de l'utilisation que vous faites des informations enregistrées dans l'application et des décisions prises sur cette base.\n\nDans les limites autorisées par la législation applicable, l'éditeur ne saurait être tenu responsable :\n- Des interruptions temporaires ou indisponibilités de l'application ;\n- Des retards ou absences de notifications ;\n- Des pertes de données résultant d'une défaillance de votre appareil, d'une désinstallation, d'une réinitialisation ou d'une absence de synchronisation ;\n- Des problèmes liés à votre connexion Internet ou aux services de prestataires tiers ;\n- Des conséquences résultant d'informations incorrectes ou incomplètes saisies par l'utilisateur ;\n- De l'utilisation de l'application en violation des présentes conditions.\n\nL'éditeur ne garantit pas que l'application répondra à tous vos besoins particuliers ni qu'elle sera exempte d'erreurs ou d'interruptions.\n\nAucune disposition des présentes conditions n'a pour objet d'exclure ou de limiter une responsabilité qui ne peut légalement être exclue ou limitée.`
        },
        {
          title: "14. Suspension et résiliation",
          content: `Vous pouvez cesser d'utiliser ${APP_NAME} à tout moment.\n\nVous pouvez également demander la suppression de votre compte selon les modalités décrites dans notre Politique de confidentialité.\n\nL'éditeur se réserve le droit de suspendre ou de restreindre temporairement l'accès à un compte lorsqu'il existe des raisons sérieuses de penser que :\n- Les présentes Conditions d'utilisation ont été violées ;\n- Le compte est utilisé à des fins frauduleuses ou illégales ;\n- Une activité compromet la sécurité de l'application ou de ses utilisateurs ;\n- Une mesure est nécessaire pour se conformer à une obligation légale.\n\nLorsque cela est possible et approprié, l'utilisateur pourra être informé de la mesure prise et de ses motifs.\n\nLa suspension ou la résiliation d'un compte ne supprime pas automatiquement les obligations légales qui continuent de s'appliquer après la fin de l'utilisation du service.`
        },
        {
          title: "15. Modification des Conditions d'utilisation",
          content: `L'éditeur peut modifier les présentes Conditions d'utilisation afin de tenir compte :\n- De l'évolution des fonctionnalités de ${APP_NAME} ;\n- Des changements techniques ou organisationnels ;\n- De l'intégration de nouveaux services ;\n- Des évolutions législatives et réglementaires ;\n- De l'amélioration des conditions d'utilisation de l'application.\n\nEn cas de modification importante, les utilisateurs pourront être informés par l'intermédiaire de l'application ou par tout autre moyen de communication approprié.\n\nLa date de dernière mise à jour figurant en haut de cette page indique la version actuellement applicable.\n\nNous vous encourageons à consulter régulièrement les présentes conditions.\n\nLa poursuite de l'utilisation de l'application après l'entrée en vigueur des modifications vaut acceptation des nouvelles conditions, sous réserve des dispositions légales applicables.`
        },
        {
          title: "16. Contact",
          content: `Pour toute question, demande d'information ou réclamation concernant les présentes Conditions d'utilisation, vous pouvez contacter l'éditeur de ${APP_NAME} :\n\n${DEVELOPER_NAME}\n\nAdresse électronique : ${APP_EMAIL}\nTéléphone : ${DEVELOPER_PHONE}\n\nNous nous engageons à examiner vos demandes avec attention et à vous apporter une réponse dans la mesure du possible.`
        }
      ]);
    }
    return ([
      {
        title: "1. Introduction",
        content: `These Terms of Use set forth the rules and conditions governing access to and use of ${APP_NAME}.\n\n${APP_NAME} is a personal management application designed to help you organize your daily activities, manage your tasks, plan your events, and receive reminders.\n\nBy creating an account, accessing the application, or using its features, you acknowledge that you have read, understood, and agreed to these Terms of Use.\n\nIf you do not agree to these terms, you must stop using the application.`
      },
      {
        title: "2. Definitions",
        content: `In these Terms of Use, the following terms have the meanings set forth below:\n\nApplication: Refers to ${APP_NAME}, including all its features and associated services.\n\nPublisher: Refers to the person responsible for the development, publication, and management of ${APP_NAME}.\n\nUser: Refers to any individual who accesses the application or uses its features.\n\nAccount: Refers to the personal space created by a user to access features that require authentication.\n\nUser Content: Refers to all information and content entered, created, or stored by the user in the application, including tasks, events, and descriptions.\n\nServices: Refers to the features offered by ${APP_NAME}, including task management, event management, reminders, and data synchronization.`
      },
      {
        title: "3. Access to the Application",
        content: `Access to ${APP_NAME} requires a compatible device and an operating system version supported by the application.\n\nCertain features may require an Internet connection, including account creation, authentication, data synchronization, and certain account management operations.\n\nOther features may be used without an Internet connection, subject to the limitations of the application.\n\nUsers are responsible for having the equipment, software, and network access necessary to use the application.\n\nThe Publisher reserves the right to update the application's technical requirements to ensure its proper operation and security.`
      },
      {
        title: "4. Account Creation and Management",
        content: `Certain features of ${APP_NAME} require you to create a user account.\n\nWhen registering, you agree to provide accurate, complete, and up-to-date information.\n\nYou are responsible for:\n- The accuracy of the information associated with your account;\n- Keeping your login credentials confidential;\n- All activity carried out through your account;\n- Updating your information when it becomes outdated.\n\nYou must notify us promptly if you become aware of any unauthorized use of your account or any situation that may compromise its security.\n\nThe Publisher reserves the right to take the necessary measures to protect an account when suspicious activity or a security risk is identified.`
      },
      {
        title: "5. Use of Features",
        content: `${APP_NAME} provides you with several features designed to make personal organization easier.\n\n5.1. Task Management\n\nYou can create, view, edit, organize, archive, and delete your tasks.\n\nYou can also set information associated with your tasks, such as descriptions, dates, times, and reminder settings.\n\n5.2. Event Management\n\nThe application allows you to create and manage events to plan your activities.\n\nYou are responsible for the information you enter about your events, including their dates, times, and descriptions.\n\n5.3. Content Organization\n\nYou can use the organizational features available in the application, including folders, to organize your tasks and activities.\n\n5.4. Reminders and Notifications\n\nYou can configure reminders to receive notifications about your tasks and events.\n\nThe operation of notifications depends, among other things, on the permissions granted to the application, your device settings, its operating system, and, when necessary, the availability of notification services.\n\nThe Publisher does not guarantee that every notification will be delivered at a specific time.\n\n5.5. Local Security\n\nThe application may offer local protection features, including PIN-based app locking and biometric or system authentication when these features are available on your device.\n\nYou are responsible for configuring and managing these security mechanisms.`
      },
      {
        title: "6. Offline Functionality and Synchronization",
        content: `${APP_NAME} allows you to use certain features without an Internet connection.\n\nData required for offline functionality may be stored locally on your device.\n\nWhen your device regains an Internet connection, certain changes may be transmitted to our servers to synchronize the information associated with your account.\n\nSynchronization depends, among other things, on:\n- The availability of your Internet connection;\n- The accessibility of our servers;\n- The status of your session;\n- The proper functioning of synchronization mechanisms.\n\nChanges made offline may not be immediately available on your other devices.\n\nYou are encouraged to verify that your data has been successfully synchronized before uninstalling the application, resetting your device, or performing any operation that may result in the loss of local data.\n\nThe Publisher cannot guarantee the recovery of data that has never been synchronized with its servers or that has been lost as a result of an operation performed on your device.`
      },
      {
        title: "7. User Obligations and Conduct",
        content: `By using ${APP_NAME}, you agree to behave in a manner that complies with applicable laws and regulations and these Terms of Use.\n\nIn particular, you agree not to:\n- Use the application for illegal or fraudulent purposes;\n- Attempt to access the application's accounts, data, or infrastructure without authorization;\n- Disrupt, compromise, or attempt to bypass the application's security mechanisms;\n- Introduce malware or any other element that may harm the operation of the application;\n- Perform operations that may overload or disrupt the servers;\n- Illegally exploit, copy, modify, or distribute any part of the application;\n- Use the application in a way that may infringe upon the rights of others.\n\nYou are solely responsible for the content you enter, store, or manage in the application.\n\nThe Publisher reserves the right to take appropriate action in the event of a violation of these terms.`
      },
      {
        title: "8. Intellectual Property",
        content: `${APP_NAME}, its interface, visual identity, graphic elements, features, source code, design elements, and content, excluding content belonging to third parties or users, are protected by applicable intellectual property laws.\n\nUnless the Publisher has given prior authorization or applicable law provides otherwise, you may not:\n- Reproduce or distribute any part of the application;\n- Modify, adapt, or create derivative works based on the application;\n- Decompile, disassemble, or attempt to extract the application's source code, except to the extent permitted by law;\n- Use the application's distinctive elements without authorization;\n- Commercially exploit the application or its components without authorization.\n\nYour use of ${APP_NAME} does not grant you any ownership rights in the application or its elements.\n\nYou retain your rights to the personal content you create and enter into the application.`
      },
      {
        title: "9. Personal Data and Privacy",
        content: `Using ${APP_NAME} may require the processing of certain personal data.\n\nThis processing is carried out in accordance with our Privacy Policy, which explains, among other things, the data we collect, the purposes for which it is used, how it is stored, any potential recipients, and the rights available to you.\n\nBy using the application, you acknowledge that you have been informed of the existence of this policy.\n\nThe Privacy Policy is part of the documents governing your use of ${APP_NAME} and should be read together with these Terms of Use.`
      },
      {
        title: "10. Third-Party Services",
        content: `${APP_NAME} may rely on services and infrastructure provided by third-party providers to support certain features.\n\nThese services may include:\n- Hosting and server infrastructure;\n- Database storage and management;\n- Authentication;\n- Data synchronization;\n- Notification delivery;\n- Electronic communications delivery.\n\nThe use of certain services may be subject to the terms and policies established by their respective providers.\n\nThe Publisher does not necessarily control all third-party services and cannot guarantee their availability or continuous operation.\n\nAny direct contractual relationship between a user and a third-party provider remains subject to that provider's terms.`
      },
      {
        title: "11. Service Availability and Changes",
        content: `The Publisher makes reasonable efforts to keep ${APP_NAME} accessible and operational under normal conditions of use.\n\nHowever, access to the application may be temporarily interrupted or restricted, particularly due to:\n- Maintenance operations;\n- Technical updates;\n- Hosting or infrastructure issues;\n- Communication network failures;\n- Security incidents;\n- Circumstances beyond the Publisher's control.\n\nThe Publisher may modify, improve, add, or remove certain features as the application evolves.\n\nWhenever reasonably possible, significant changes that may affect the use of the service may be communicated to users.\n\nThe Publisher does not guarantee that all features will remain permanently available or unchanged over time.`
      },
      {
        title: "12. Application Updates",
        content: `${APP_NAME} may receive updates intended to improve its features, performance, compatibility, and security.\n\nSome updates may be downloaded automatically or may require action on your part.\n\nInstalling certain updates may be necessary to continue using specific features or to benefit from the latest security improvements.\n\nYou are encouraged to keep the application up to date to enjoy the best possible experience and reduce the risks associated with using an outdated version.\n\nThe Publisher cannot guarantee optimal application performance when you are using a version that is no longer supported.`
      },
      {
        title: "13. Liability and Limitations",
        content: `The application is provided to help you manage your personal activities. It is an assistance tool and does not replace your own judgment or verification.\n\nYou remain responsible for how you use the information stored in the application and for any decisions you make based on that information.\n\nTo the extent permitted by applicable law, the Publisher shall not be held liable for:\n- Temporary interruptions or unavailability of the application;\n- Delayed or undelivered notifications;\n- Data loss resulting from device failure, uninstallation, a device reset, or a lack of synchronization;\n- Issues related to your Internet connection or third-party provider services;\n- Consequences resulting from incorrect or incomplete information entered by the user;\n- Use of the application in violation of these terms.\n\nThe Publisher does not guarantee that the application will meet all your specific needs or that it will be free from errors or interruptions.\n\nNothing in these terms is intended to exclude or limit any liability that cannot legally be excluded or limited.`
      },
      {
        title: "14. Suspension and Termination",
        content: `You may stop using ${APP_NAME} at any time.\n\nYou may also request the deletion of your account in accordance with the procedures described in our Privacy Policy.\n\nThe Publisher reserves the right to temporarily suspend or restrict access to an account when there are reasonable grounds to believe that:\n- These Terms of Use have been violated;\n- The account is being used for fraudulent or illegal purposes;\n- An activity compromises the security of the application or its users;\n- Such action is necessary to comply with a legal obligation.\n\nWhenever possible and appropriate, the user may be notified of the action taken and the reasons for it.\n\nThe suspension or termination of an account does not automatically eliminate legal obligations that continue to apply after the use of the service has ended.`
      },
      {
        title: "15. Changes to the Terms of Use",
        content: `The Publisher may modify these Terms of Use to reflect:\n- Changes to the features of ${APP_NAME};\n- Technical or organizational changes;\n- The integration of new services;\n- Changes in laws and regulations;\n- Improvements to the terms governing the use of the application.\n\nIn the event of significant changes, users may be notified through the application or by any other appropriate means of communication.\n\nThe last updated date displayed at the top of this page indicates the version currently in effect.\n\nWe encourage you to review these terms regularly.\n\nYour continued use of the application after the changes take effect constitutes acceptance of the updated terms, subject to applicable legal requirements.`
      },
      {
        title: "16. Contact",
        content: `For any questions, requests for information, or complaints regarding these Terms of Use, you can contact the Publisher of ${APP_NAME}:\n\n${DEVELOPER_NAME}\n\nEmail address: ${APP_EMAIL}\nPhone: ${DEVELOPER_PHONE}\n\nWe are committed to carefully reviewing your requests and providing a response whenever possible.`
      }
    ]);
  }, [i18n.language]);

  useEffect(() => {
    const onResize = () => {
      timeout.current && clearTimeout(timeout.current);

      timeout.current = setTimeout(() => {
        const windowWidth = window.innerWidth;
        const navWidth = navRef.current?.offsetWidth ?? 0;

        if (!navRef.current) return;
        navRef.current.style.left = (windowWidth / 2 - navWidth / 2) + "px";
      }, 200);
    }

    onResize();

    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      timeout.current && clearTimeout(timeout.current);
    }
  }, []);

  useEffect(() => {
    const lngTab = ["en", "fr"];

    if (language && lngTab.includes(language)) {
      i18n.changeLanguage(language);
    }
    else {
      const lng = navigator.language.split("-").shift() ?? "en";

      if (lngTab.includes(lng)) {
        i18n.changeLanguage(lng);
      }
      else {
        i18n.changeLanguage("en");
      }
    }
  }, [language]);

  const handleScrollToTarget = useCallback((target: 1 | 2) => {
    if (target == 1) {
      policyRef.current?.scrollIntoView({
        behavior: "smooth",
      });
    }
    else if (target == 2) {
      termsRef.current?.scrollIntoView({
        behavior: "smooth",
      });
    }
  }, [active]);

  useEffect(() => {
    const onScroll = () => {
      visibleTimeout.current && clearTimeout(visibleTimeout.current);
      const p = policyRef.current;
      const t = termsRef.current;
      const y = window.scrollY;

      if (p && t) {
        if (t.getBoundingClientRect().top - 100 > 0) {
          setActive(1);
        }
        else {
          setActive(2);
        }
      }

      if (y > 100) {
        setVisible(true);
        visibleTimeout.current = setTimeout(() => {
          setVisible(false);
        }, 1500);
      }
      else {
        setVisible(false);
      }
    }

    window.addEventListener("scroll", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      visibleTimeout.current && clearTimeout(visibleTimeout.current);
    }
  }, []);

  const handleScroll = useCallback(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "smooth",
    });
  }, [active]);

  return (
    <main className="transition-default w-full min-h-dvh flex flex-col items-center dark:bg-white/5 bg-black/5 pt-20">

      {/* Nav */}

      <nav
        ref={navRef}
        className="transition-default fixed left-0 top-0 min-[1300px]:w-200 w-[90%] h-15 dark:bg-black bg-white rounded-full shadow-lg dark:shadow-black/20 shadow-black/10 translate-y-5 z-10"
      >
        <div className="transition-default size-full flex justify-between items-center dark:bg-white/10 bg-white border dark:border-white/10 border-black/10 rounded-full px-3">
          <div className="transition-default flex items-center shrink-0">
            <Image
              src="/img/logo.png"
              alt={`${APP_NAME} logo`}
              width={100}
              height={100}
              loading="eager"
              className="transition-default size-10 aspect-square -translate-y-0.75"
            />

            <Component
              component="span"
              className="transition-default -translate-x-2 tracking-widest"
            >
              {(APP_NAME).slice(1)}
            </Component>
          </div>

          <div className="transition-default flex flex-row items-center gap-5">

            {/* Language */}

            <div className={clsx(
              "group",
              "transition-default relative w-22 h-10 flex justify-center items-center shrink-0 dark:bg-black/20 bg-black/5 rounded-xl border dark:border-white/5 border-black/5 px-2 cursor-pointer",
            )}>
              <Component className={clsx(
                "transition-default absolute left-0 w-1/2 h-[80%] dark:bg-emerald-500/15 bg-emerald-500/30 rounded-lg pointer-events-none",
                i18n.language == "en" ? "translate-x-9.5" : "translate-x-1",
              )} />

              <div
                onClick={() => i18n.changeLanguage("fr")}
                className="transition-default w-1/2 h-full flex justify-center items-center z-1"
              >
                <Component
                  component="span"
                  className={clsx(
                    "transition-default",
                    i18n.language == "fr" ? "font-bold" : "dark:opacity-80 font-medium lg:group-hover:font-bold",
                  )}
                >
                  Fr
                </Component>
              </div>

              <div
                onClick={() => i18n.changeLanguage("en")}
                className="transition-default w-1/2 h-full flex justify-center items-center z-1"
              >
                <Component
                  component="span"
                  className={clsx(
                    "transition-default",
                    i18n.language == "en" ? "font-bold" : "dark:opacity-80 font-medium lg:group-hover:font-bold",
                  )}
                >
                  En
                </Component>
              </div>
            </div>

            {/* Theme */}

            <div
              onClick={() => setTheme(theme == "light" ? "dark" : "light")}
              className={clsx(
                "group",
                "transition-default size-10 flex justify-center items-center dark:bg-black/20 bg-black/5 border dark:border-white/5 border-black/5 rounded-md cursor-pointer active:scale-90",
              )}
            >
              <ThemeIcon className="transition-default text-lg dark:text-white text-yellow-500 lg:group-hover:scale-105 lg:group-hover:-translate-y-0.5 lg:group-hover:text-emerald-500" />
            </div>
          </div>
        </div>
      </nav>

      {/* Content */}

      <div className="transition-default min-[1300px]:w-325 w-full flex flex-col items-center">

        {/* Section 1 */}

        <Component className="transition-default md:w-150 w-full flex flex-col items-center gap-5 mt-20 px-3">
          <Component
            component="h1"
            className="transition-default dark:text-white text-black font-bold text-5xl text-center"
          >
            {t("section_1_item_1")}
          </Component>

          <Component
            component="h3"
            className="transition-default font-bold text-center"
          >
            {t("section_1_item_2")}
          </Component>

          <Component className="transition-default w-full flex flex-row justify-center items-center gap-3">
            <div className="transition-default size-2 bg-emerald-500 rounded-full shrink-0" />

            <Component
              component="h3"
              className="transition-default text-center text-sm opacity-70 tracking-widest"
            >
              {t("section_1_item_3")}
            </Component>
          </Component>
        </Component>

        {/* Section 2 */}

        <Component className="transition-default w-full flex justify-center sm:mt-20 sm:px-10 px-5">
          <div className="transition-default lg:w-250 w-full flex max-md:flex-col gap-10">

            {/* Left side */}

            <div className="transition-default sticky md:top-20 top-12 md:w-55 w-full flex flex-col items-center gap-5 shrink-0 pt-10 z-5 self-start">
              <div className="transition-default w-full max-md:hidden">
                <Component
                  component="h4"
                  className="transition-default text-sm opacity-80"
                >
                  {t("section_2_item_1")}
                </Component>
              </div>

              <div className="transition-default w-full flex md:flex-col max-[350px]:flex-wrap items-center">
                {
                  [
                    t("section_2_privacy"),
                    t("section_2_terms"),
                  ].map((item, i) => (
                    <div
                      key={i}
                      onClick={() => handleScrollToTarget((i + 1) as any)}
                      className="transition-default w-full rounded-2xl cursor-pointer dark:bg-black bg-white max-sm:shadow-lg dark:max-sm:shadow-black/50 max-sm:shadow-black/10"
                    >
                      <div className={clsx(
                        "transition-default w-full md:min-h-16 min-h-12 flex items-center gap-5 px-3 py-2 rounded-2xl",
                        active == i + 1 ? "bg-emerald-500/10" : "dark:bg-white/5 bg-black/5",
                      )}>
                        <span className={clsx(
                          "transition-default sm:text-sm text-xs",
                          active == i + 1 && "dark:text-emerald-200 text-emerald-600 font-bold",
                        )}>
                          {String(i + 1).padStart(2, "0")}
                        </span>

                        <span className={clsx(
                          "transition-default tracking-wide max-sm:text-sm",
                          active == i + 1 && "dark:text-emerald-200 text-emerald-600 font-bold",
                        )}>
                          {item}
                        </span>
                      </div>
                    </div>
                  ))
                }
              </div>
            </div>

            {/* Right side */}

            <div className="transition-default w-full flex flex-col items-center gap-20">
              {
                [
                  {
                    title: t("section_2_privacy"),
                    key: "section_2_privacy"
                  },
                  {
                    title: t("section_2_terms"),
                    key: "section_2_terms"
                  },
                ].map((item, i) => {
                  return (
                    <div
                      key={i}
                      ref={(ref) => {
                        i == 0 && (policyRef.current = ref);
                        i == 1 && (termsRef.current = ref);
                      }}
                      className="transition-default w-full border dark:border-white/10 border-black/10 rounded-2xl dark:bg-white/2 bg-white shadow-lg dark:shadow-black/50 shadow-black/10 sm:px-10 px-5 py-10"
                    >

                      {/* Title */}

                      <div
                        key={i}
                        className="transition-default w-full flex justify-between items-center border-b dark:border-b-white/10 border-b-black/10 pb-5"
                      >
                        <Component
                          component="h3"
                          className="transition-default text-2xl dark:text-white text-black font-bold"
                        >
                          {item.title}
                        </Component>

                        <span className="transition-default text-3xl font-extrabold opacity-10">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                      </div>

                      {/* Desc */}

                      <div className="transition-default w-full my-5">
                        <Component
                          component="span"
                          className="transition-default"
                        >
                          {t(`${item.key}_desc`, { name: APP_NAME })}
                        </Component>
                      </div>

                      {/* Content */}

                      <div className="transition-default w-full flex flex-col items-center gap-5">
                        {
                          i == 0 && privacyPolicy.map((data, i) => (
                            <div
                              key={i}
                              className="transition-default w-full flex flex-col gap-2"
                            >

                              {/* Title */}

                              <Component
                                component="span"
                                className="transition-default text-lg dark:text-white text-black font-medium"
                              >
                                {data.title}
                              </Component>

                              {/* Content */}

                              <Component
                                component="p"
                                className="transition-default dark:text-white text-black opacity-80 whitespace-pre-line"
                              >
                                {data.content}
                              </Component>
                            </div>
                          ))
                        }

                        {
                          i == 1 && terms.map((data, i) => (
                            <div
                              key={i}
                              className="transition-default w-full flex flex-col gap-2"
                            >

                              {/* Title */}

                              <Component
                                component="span"
                                className="transition-default text-lg dark:text-white text-black font-medium"
                              >
                                {data.title}
                              </Component>

                              {/* Content */}

                              <Component
                                component="p"
                                className="transition-default dark:text-white text-black opacity-80 whitespace-pre-line"
                              >
                                {data.content}
                              </Component>
                            </div>
                          ))
                        }
                      </div>
                    </div>
                  )
                })
              }
            </div>
          </div>
        </Component>

        {/* Section 3 */}

        <Component className="transition-default w-full flex justify-center mt-20 mb-25 px-10">
          <span className="transition-default text-center">
            &copy; {APP_NAME} {date.getFullYear()},
            &nbsp;
            <Link
              href={`mailto:${DEVELOPER_EMAIL}`}
              className="transition-default font-bold tracking-widest"
            >
              {DEVELOPER_EMAIL}
            </Link>
          </span>
        </Component>
      </div>

      {/* Scroll button */}

      <div
        onClick={handleScroll}
        className={clsx(
          "transition-default fixed right-0 bottom-0 z-100 sm:-translate-x-10 -translate-x-3 -translate-y-10 dark:bg-black bg-white cursor-pointer rounded-full shadow-lg dark:shadow-black/50 shadow-black/20 active:scale-90",
          !visible && "pointer-events-none opacity-0",
        )}
      >
        <div className="transition-default size-10 flex justify-center items-center dark:bg-white/10 bg-white rounded-full border dark:border-white/5 border-black/10">
          <FaChevronUp className="transition-default text-xl" />
        </div>
      </div>
    </main>
  );
}
